# Seed Data Script (Sync)
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from app.core.config import settings
from app.models.commune import Commune
from app.models.service import Category
# Ensure all models are loaded for mappers
from app.db import base  # noqa: F401

# Force sync driver
sync_url = settings.SYNC_DATABASE_URL.replace("postgresql+asyncpg", "postgresql")
engine = create_engine(sync_url, connect_args={'client_encoding': 'utf8'})
SessionSync = sessionmaker(bind=engine)

communes_data = [
    {"name": "Abobo", "slug": "abobo"},
    {"name": "Adjamé", "slug": "adjame"},
    {"name": "Anyama", "slug": "anyama"},
    {"name": "Attécoubé", "slug": "attecoube"},
    {"name": "Bingerville", "slug": "bingerville"},
    {"name": "Cocody", "slug": "cocody"},
    {"name": "Koumassi", "slug": "koumassi"},
    {"name": "Marcory", "slug": "marcory"},
    {"name": "Plateau", "slug": "plateau"},
    {"name": "Port-Bouët", "slug": "port-bouet"},
    {"name": "Treichville", "slug": "treichville"},
    {"name": "Yopougon", "slug": "yopougon"},
    {"name": "Songon", "slug": "songon"}
]

categories_data = [
    {"name": "Coiffure femme", "slug": "coiffure-femme", "icon": "woman"},
    {"name": "Coiffure homme / Barber", "slug": "coiffure-homme", "icon": "man"},
    {"name": "Tresses & locks", "slug": "tresses-locks", "icon": "braid"},
    {"name": "Lissage & soins", "slug": "lissage-soins", "icon": "treatment"},
    {"name": "Coloration", "slug": "coloration", "icon": "color"},
    {"name": "Brushing & mise en forme", "slug": "brushing", "icon": "style"},
    {"name": "Pose perruque / weave", "slug": "perruque-weave", "icon": "wig"},
    {"name": "Onglerie", "slug": "onglerie", "icon": "nails"},
    {"name": "Maquillage", "slug": "maquillage", "icon": "makeup"},
    {"name": "Soins visage", "slug": "soins-visage", "icon": "facial"},
    {"name": "Massage", "slug": "massage", "icon": "massage"},
    {"name": "Épilation", "slug": "epilation", "icon": "wax"},
    {"name": "Mariage / événementiel", "slug": "mariage", "icon": "wedding"}
]

def seed_data():
    session = SessionSync()
    try:
        # Communes
        print("Seeding Communes...")
        for data in communes_data:
            stmt = select(Commune).where(Commune.slug == data["slug"])
            result = session.execute(stmt)
            obj = result.scalar_one_or_none()
            if not obj:
                formatted_data = Commune(name=data["name"], slug=data["slug"])
                session.add(formatted_data)
        
        # Categories
        print("Seeding Categories...")
        for data in categories_data:
            stmt = select(Category).where(Category.slug == data["slug"])
            result = session.execute(stmt)
            obj = result.scalar_one_or_none()
            if not obj:
                formatted_data = Category(name=data["name"], slug=data["slug"], icon=data["icon"])
                session.add(formatted_data)
        
        session.commit()
        print("Seeding Complete!")
    except Exception as e:
        print(f"Error seeding data: {e}")
        session.rollback()
    finally:
        session.close()

if __name__ == "__main__":
    seed_data()
