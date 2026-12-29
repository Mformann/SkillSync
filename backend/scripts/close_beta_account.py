"""Operator steps for an independently verified support case. Run from backend/."""
import argparse
from uuid import UUID

from app.database import SessionLocal
from app.growth_models import PassportShare
from app.routers.optimization import purge_application_data


def revoke_links(db, user_id):
    db.query(PassportShare).filter_by(user_id=user_id, revoked=False).update({"revoked": True})
    db.commit()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("step", choices=("revoke-links", "purge"))
    parser.add_argument("user_id", type=UUID, help="Verified original Supabase user UUID from the support case")
    args = parser.parse_args()
    print("Check the project and verified account UUID against the closure case.")
    if input(f"Type {args.step} {args.user_id} to confirm: ") != f"{args.step} {args.user_id}":
        parser.exit(1, "Confirmation did not match.\n")
    with SessionLocal() as db:
        if args.step == "revoke-links":
            revoke_links(db, str(args.user_id))
        else:
            purge_application_data(db, str(args.user_id))
    print("Application step complete. Follow the account closure runbook for the remaining checks.")


if __name__ == "__main__":
    main()
