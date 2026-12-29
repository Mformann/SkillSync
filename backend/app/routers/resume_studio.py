import re
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, ValidationError
from sqlalchemy.orm import Session

from .. import models
from ..auth_utils import AuthenticatedUser, require_adult_beta
from ..database import get_session
from ..services.analysis_runs import derived_is_stale, material_fingerprint, require_current_result
from ..services.resume_studio_service import build_grounded_draft, claim_warnings, export_docx

router = APIRouter()


class VersionCreate(BaseModel):
    name: str | None = Field(default=None, max_length=160)
    template: str = Field(default="classic", pattern="^(classic|modern)$")


class ResumeBasics(BaseModel):
    name: str
    email: str
    phone: str
    location: str
    links: list[str]


class EvidenceBullet(BaseModel):
    id: str
    text: str
    requirement: str


class ResumeContent(BaseModel):
    basics: ResumeBasics
    headline: str
    summary: str
    skills: list[str]
    evidence: list[EvidenceBullet]


class VersionUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    template: str = Field(pattern="^(classic|modern)$")
    content: ResumeContent


def _recover_content(raw):
    """Present the editable fields of older incomplete drafts without rewriting the row."""
    raw = raw if isinstance(raw, dict) else {}
    basics = raw.get("basics")
    basics = basics if isinstance(basics, dict) else {}

    def text(values, key):
        value = values.get(key)
        return value if isinstance(value, str) else ""

    def strings(value):
        return [item for item in value if isinstance(item, str)] if isinstance(value, list) else []

    evidence = raw.get("evidence")
    bullets = []
    if isinstance(evidence, list):
        for index, item in enumerate(evidence):
            if isinstance(item, dict):
                bullets.append(EvidenceBullet(
                    id=text(item, "id") or f"recovered-{index + 1}",
                    text=text(item, "text"),
                    requirement=text(item, "requirement"),
                ))
    return ResumeContent(
        basics=ResumeBasics(
            name=text(basics, "name"), email=text(basics, "email"),
            phone=text(basics, "phone"), location=text(basics, "location"),
            links=strings(basics.get("links")),
        ),
        headline=text(raw, "headline"),
        summary=text(raw, "summary"),
        skills=strings(raw.get("skills")),
        evidence=bullets,
    )


def _out(version: models.ResumeVersion) -> dict:
    warnings = list(version.warnings or [])
    try:
        content = ResumeContent.model_validate(version.content)
    except ValidationError:
        content = _recover_content(version.content)
        warnings.append({"code": "incomplete_draft", "severity": "high",
                         "message": "This older draft is incomplete. Review the recovered fields and save before exporting."})
    return {
        "id": version.id, "analysis_id": version.analysis_id, "workspace_id": version.target_job_id,
        "name": version.name, "template": version.template, "content": content.model_dump(),
        "warnings": warnings, "created_at": version.created_at, "updated_at": version.updated_at,
        "stale": derived_is_stale(version.analysis, version.source_input_hash),
    }


def _owned(version_id: int, user: AuthenticatedUser, db: Session) -> models.ResumeVersion:
    version = db.query(models.ResumeVersion).filter(
        models.ResumeVersion.id == version_id, models.ResumeVersion.user_id == user.id,
    ).first()
    if not version:
        raise HTTPException(status_code=404, detail="Resume version not found.")
    return version


@router.post("/analyses/{analysis_id}/versions", status_code=status.HTTP_201_CREATED)
def create_version(
    analysis_id: int,
    payload: VersionCreate,
    db: Session = Depends(get_session),
    current_user: AuthenticatedUser = Depends(require_adult_beta),
):
    analysis = db.query(models.Analysis).filter(
        models.Analysis.id == analysis_id, models.Analysis.user_id == current_user.id,
    ).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found.")
    if not analysis.target_job_id:
        raise HTTPException(status_code=409, detail="Run the explainable analysis before tailoring a resume.")
    require_current_result(analysis)
    content, source_map = build_grounded_draft(analysis)
    source_map["limited_analysis"] = analysis.ai_provider != "groq"
    count = db.query(models.ResumeVersion).filter(models.ResumeVersion.analysis_id == analysis.id).count()
    suffix = f" resume v{count + 1}"
    version = models.ResumeVersion(
        user_id=current_user.id, analysis_id=analysis.id, target_job_id=analysis.target_job_id,
        name=payload.name or analysis.target_job.title[:160 - len(suffix)] + suffix,
        template=payload.template, content=content, source_map=source_map,
        warnings=claim_warnings(content, source_map, analysis.ai_provider != "groq"),
        source_input_hash=material_fingerprint(analysis),
    )
    db.add(version)
    db.commit()
    db.refresh(version)
    return _out(version)


@router.get("/analyses/{analysis_id}/versions")
def list_versions(
    analysis_id: int,
    db: Session = Depends(get_session),
    current_user: AuthenticatedUser = Depends(require_adult_beta),
):
    owned = db.query(models.Analysis.id).filter(
        models.Analysis.id == analysis_id, models.Analysis.user_id == current_user.id,
    ).first()
    if not owned:
        raise HTTPException(status_code=404, detail="Analysis not found.")
    versions = db.query(models.ResumeVersion).filter(
        models.ResumeVersion.analysis_id == analysis_id,
        models.ResumeVersion.user_id == current_user.id,
    ).order_by(models.ResumeVersion.updated_at.desc()).all()
    return [_out(item) for item in versions]


@router.patch("/versions/{version_id}")
def update_version(
    version_id: int,
    payload: VersionUpdate,
    db: Session = Depends(get_session),
    current_user: AuthenticatedUser = Depends(require_adult_beta),
):
    version = _owned(version_id, current_user, db)
    version.name = payload.name
    version.template = payload.template
    version.content = payload.content.model_dump()
    limited = version.source_map.get("limited_analysis")
    if limited is None:
        limited = any(w.get("code") == "limited_analysis" for w in version.warnings or [])
        if version.source_input_hash == material_fingerprint(version.analysis):
            limited = version.analysis.ai_provider != "groq"
    version.warnings = claim_warnings(version.content, version.source_map, limited)
    version.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(version)
    return _out(version)


@router.get("/versions/{version_id}/docx")
def download_docx(
    version_id: int,
    db: Session = Depends(get_session),
    current_user: AuthenticatedUser = Depends(require_adult_beta),
):
    version = _owned(version_id, current_user, db)
    try:
        ResumeContent.model_validate(version.content)
    except ValidationError as exc:
        raise HTTPException(409, "Review and save the recovered resume draft before exporting.") from exc
    filename = re.sub(r"[^A-Za-z0-9._-]+", "-", version.name).strip("-") or "tailored-resume"
    return StreamingResponse(
        export_docx(version.content, version.template),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{filename}.docx"'},
    )
