import sys
import os
sys.path.append(os.getcwd())
import json
from sqlalchemy.orm import Session
from app.db.session import engine
import app.db.base # Register all models
from app.models.business import Business, BusinessHour, BusinessCommuneFee
from app.models.service import Service, Category
from app.models.commune import Commune
from app.models.user import User
from datetime import time
import uuid

def seed_phase3_data():
    session = Session(bind=engine)
    try:
        print("Seeding Phase 3 Data...")
        
        # 1. Find or Create Owner
        owner = session.query(User).filter(User.email == "pro_phase3@example.com").first()
        if not owner:
            # Need to hash password properly? For now simpler to use existing mechanism or just raw
            # Actually simplest is to just manually create random ID, we don't need to login as Pro yet
            owner = User(
                email="pro_phase3@example.com", 
                password_hash="fakehash", 
                role="PRO",
                first_name="Jean",
                last_name="Pro"
            )
            session.add(owner)
            session.commit()
            
        # 2. Create Business "Salon Phase3"
        biz = session.query(Business).filter(Business.name == "Salon Phase3").first()
        if not biz:
            # Get Cocody
            cocody = session.query(Commune).filter(Commune.slug == "cocody").first()
            if not cocody: raise Exception("Seed Communes first")
            
            biz = Business(
                owner_user_id=owner.id,
                name="Salon Phase3",
                description="Test for Availability",
                primary_commune_id=cocody.id,
                is_salon=True,
                is_home_service=True,
                status="ACTIVE"
            )
            session.add(biz)
            session.commit()
            
        # 3. Add Hours (Mon 09:00 - 12:00)
        # Clear existing
        session.query(BusinessHour).filter(BusinessHour.business_id == biz.id).delete()
        
        # Add Mon (0)
        h1 = BusinessHour(business_id=biz.id, day_of_week=0, start_time=time(9,0), end_time=time(12,0))
        # Add Tue (1)
        h2 = BusinessHour(business_id=biz.id, day_of_week=1, start_time=time(9,0), end_time=time(18,0))
        session.add_all([h1, h2])
        
        # 4. Add Service "Coupe" 60min 5000
        cat = session.query(Category).first()
        svc = session.query(Service).filter(Service.name == "Coupe Test", Service.business_id == biz.id).first()
        if not svc:
            svc = Service(
                business_id=biz.id,
                category_id=cat.id,
                name="Coupe Test",
                description="Testing",
                price_amount=5000,
                duration_minutes=60,
                is_active=True
            )
            session.add(svc)
        
        # 5. Add Fee (Plateau = 2000)
        plateau = session.query(Commune).filter(Commune.slug == "plateau").first()
        if plateau:
             # Check if exists
             fee = session.query(BusinessCommuneFee).filter(
                 BusinessCommuneFee.business_id == biz.id, 
                 BusinessCommuneFee.commune_id == plateau.id
             ).first()
             if not fee:
                 fee = BusinessCommuneFee(
                     business_id=biz.id,
                     commune_id=plateau.id,
                     travel_fee_amount=2000,
                     is_served=True
                 )
                 session.add(fee)
        
        session.commit()
        print(f"Seeded Business: {biz.id}")
        print(f"Seeded Service: {svc.id}")
        print(f"Seeded Commune (Plateau): {plateau.id if plateau else 'None'}")
        
        # Write IDs to file for test script
        with open("phase3_ids.json", "w") as f:
            json.dump({
                "business_id": str(biz.id),
                "service_id": str(svc.id),
                "plateau_id": plateau.id if plateau else None,
                "cocody_id": cocody.id if cocody else None
            }, f)
            
    except Exception as e:
        print(f"Error: {e}")
        session.rollback()
    finally:
        session.close()

if __name__ == "__main__":
    seed_phase3_data()
