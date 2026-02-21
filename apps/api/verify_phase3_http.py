import sys
import os
import json
import requests
from datetime import datetime, timedelta

import time
# Configuration
BASE_URL = "http://localhost:8013/api/v1"
EMAIL = f"client_test_{int(time.time())}@example.com"
PASSWORD = "password123"

def req(method, endpoint, data=None, token=None, is_form=False):
    url = f"{BASE_URL}{endpoint}"
    headers = {}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    
    try:
        # print(f"DEBUG REQ: {method} {url}", flush=True)
        response = None
        if method == "GET":
            # Data usually query params for GET
            response = requests.get(url, headers=headers, params=data)
        elif method == "POST":
            if is_form:
                response = requests.post(url, headers=headers, data=data)
            else:
                response = requests.post(url, headers=headers, json=data)
        elif method == "PUT":
            response = requests.put(url, headers=headers, json=data)
        elif method == "DELETE":
            response = requests.delete(url, headers=headers)
        
        if response.status_code == 204:
            return None
            
        try:
            return response.json()
        except:
            if response.status_code >= 400:
                 print(f"Error {response.status_code}: {response.text}", flush=True)
            return None
            
    except Exception as e:
        print(f"REQ EXCEPTION for {url}: {e}", flush=True)
        return None

def main():
    print("--- Phase 3 Verification (Requests) ---")
    
    # 1. Register/Login Client
    print("\n1. Auth Client...")
    login_data = {"username": EMAIL, "password": PASSWORD}
    
    auth_res = req("POST", "/auth/login", login_data, is_form=True)
    if not auth_res or "access_token" not in auth_res:
        print("Creating user...")
        req("POST", "/auth/register", {
            "email": EMAIL, 
            "password": PASSWORD, 
            "role": "CLIENT", 
            "first_name": "Test", 
            "last_name": "Client",
            "phone": "+22501020304"
        })
        auth_res = req("POST", "/auth/login", login_data, is_form=True)
        
    if not auth_res or "access_token" not in auth_res:
        print("Failed to auth. Exiting.", flush=True)
        return

    token = auth_res["access_token"]
    print(f"Token: {token[:10]}...", flush=True)

    # 2. Read Seeded Data
    try:
        with open("phase3_ids.json", "r") as f:
            ids = json.load(f)
        print(f"IDs: {ids}", flush=True)
    except FileNotFoundError:
        print("phase3_ids.json not found. Run seed_phase3.py first.", flush=True)
        return
    
    business_id = ids["business_id"]
    service_id = ids["service_id"]
    plateau_id = ids["plateau_id"]
    
    # 3. Test Availability
    print("\n3. Testing Availability...")
    today = datetime.now()
    days_ahead = 0 - today.weekday()
    if days_ahead <= 0: days_ahead += 7
    next_monday = today + timedelta(days=days_ahead)
    date_str = next_monday.strftime("%Y-%m-%d")
    print(f"Checking Monday {date_str}...", flush=True)
    
    avail = req("GET", f"/public/businesses/{business_id}/availability", {"date": date_str, "service_id": service_id}, token=token)
    if avail and 'slots' in avail:
        print(f"Slots found: {len(avail['slots'])}", flush=True)
        if len(avail['slots']) > 0:
            starts = [s['start'] for s in avail['slots']]
            print(f"Starts: {starts[:3]}...{starts[-1]}", flush=True)
        
    # 4. Test Booking (Domicile)
    print("\n4. Creating Domicile Booking (Plateau)...")
    start_at = next_monday.replace(hour=10, minute=0, second=0, microsecond=0).strftime("%Y-%m-%dT%H:%M:%S")
    
    booking_payload = {
        "business_id": business_id,
        "service_id": service_id,
        "booking_type": "DOMICILE",
        "commune_id": plateau_id,
        "start_at": start_at
    }
    
    booking_res = req("POST", "/client/bookings", booking_payload, token)
    booking_id = None
    if booking_res and 'id' in booking_res:
        print(f"Booking Created: {booking_res['id']}", flush=True)
        print(f"Total Price: {booking_res.get('total_price_amount')} (Expect 5000+2000=7000)", flush=True)
        booking_id = booking_res['id']
        
        # 5. Check Availability Again
        print("\n5. Checking Availability Update...", flush=True)
        avail_2 = req("GET", f"/public/businesses/{business_id}/availability", {"date": date_str, "service_id": service_id}, token=token)
        if avail_2:
            for s in avail_2['slots']:
                if s['start'] == '10:00':
                    print(f"Slot 10:00 Available: {s['available']}", flush=True)
    elif booking_res:
         print(f"Booking Failed: {booking_res}", flush=True)
                
    # 6. Test Cancel
    if booking_id:
        print("\n6. Cancelling Booking...", flush=True)
        cancel_res = req("POST", f"/client/bookings/{booking_id}/cancel", {"reason": "Test"}, token)
        if cancel_res:
             print(f"Status: {cancel_res.get('status')}", flush=True)

if __name__ == "__main__":
    main()
