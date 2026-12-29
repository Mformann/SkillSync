from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import models
from ..auth_utils import AuthenticatedUser, require_adult_beta
from ..database import get_session
from ..schemas import DashboardSummary
from ..services.analysis_views import dashboard_summary
from ..services.list_queries import analysis_options

router = APIRouter()


@router.get("/summary", response_model=DashboardSummary)
def get_dashboard_summary(db: Session = Depends(get_session), current_user: AuthenticatedUser = Depends(require_adult_beta)):
    analyses = db.query(models.Analysis).filter(models.Analysis.user_id == current_user.id).order_by(
        models.Analysis.id.desc()).options(*analysis_options()).yield_per(100)
    return dashboard_summary(analyses)
