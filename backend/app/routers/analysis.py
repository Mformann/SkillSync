from fastapi import APIRouter, Depends
from pydantic import BaseModel
from ..auth_utils import AuthenticatedUser, require_adult_beta

router = APIRouter()

class SkillGapRequest(BaseModel):
    skills: list[str]
    job_requirements: list[str]

@router.post("/skill-gap-analysis")
def skill_gap_analysis(request: SkillGapRequest, current_user: AuthenticatedUser = Depends(require_adult_beta)):
    missing_skills = [skill for skill in request.job_requirements if skill not in request.skills]
    return {"missing_skills": missing_skills, "message": "Skill gap analysis completed."}
