import json
import os

langs = ['bn', 'en', 'gu', 'hi', 'kn', 'ml', 'mr', 'pa', 'ta', 'te']
base_dir = r"d:\patient_panel-main\src\i18n\translations"

new_keys = {
    "common": {
        "all": "All",
        "consultation": "Consultation",
        "reviews": "reviews",
        "saving": "Saving..."
    },
    "hero": {
        "journeyStart": "Your Journey to",
        "betterCare": "Better Care",
        "startsHere": "Starts Here"
    },
    "dashboard": {
        "browseHospitals": "Browse Hospitals",
        "loadingRecommendations": "Loading recommendations...",
        "noRecommendations": "No recommendations available.",
        "loadingHospitals": "Loading hospitals...",
        "noHospitals": "No hospitals found."
    },
    "hospitalCard": {
        "liveQueueStatus": "Live Queue Status",
        "nextSlot": "Next slot:",
        "slotsFillingUp": "Slots filling up",
        "availableNow": "Available now",
        "waiting": "waiting"
    },
    "addFamilyMember": {
        "desc": "Extend your premium care benefits to your loved ones. Once added, you can manage their appointments, lab reports, and medical history seamlessly.",
        "identificationDetails": "Identification Details",
        "fullLegalName": "Full Legal Name *",
        "relationshipStar": "Relationship *",
        "dob": "Date of Birth",
        "contactInfo": "Contact Information",
        "emailAddress": "Email Address",
        "phoneNumberStar": "Phone Number *"
    },
    "bookingDetails": {
        "visitSummary": "Visit Summary",
        "needReschedule": "Need to reschedule?",
        "rescheduleDesc": "Life happens. You can modify or cancel this booking up to 2 hours before the slot.",
        "manageBooking": "Manage Booking"
    },
    "appointmentConfirmation": {
        "appointmentConfirmed": "Appointment Confirmed",
        "patientName": "Patient Name",
        "facility": "Facility",
        "dateTime": "Date & Time",
        "estWait": "Est. Wait",
        "minutes": "minutes",
        "preVisitInstructions": "Pre-Visit instructions",
        "arriveEarly": "Please arrive at the Hospital 15 minutes before your slot",
        "carryHistory": "Carry your Previous medical history if available.",
        "downloadReceipt": "Download Receipt",
        "digitalToken": "Digital Token",
        "priorityCareLane": "Priority Care Lane",
        "quickCheckInOtp": "Quick Check-in OTP",
        "otpDesc": "Show this code at the hospital's reception kiosk to automatically signal your arrival.",
        "backToDashboard": "Back to Dashboard"
    },
    "payment": {
        "bookingSummary": "Booking Summary",
        "provider": "Provider",
        "service": "Service",
        "dateTime": "Date & Time",
        "feesTaxes": "Fees & Taxes",
        "consultationFee": "Consultation Fee",
        "platformFee": "Platform Fee",
        "totalAmount": "Total Amount",
        "selectPaymentMethod": "Select Payment Method",
        "upi": "UPI",
        "creditDebitCard": "Credit/Debit Card",
        "netBanking": "Net Banking",
        "cashAtClinic": "Cash at Clinic",
        "verifyUpiId": "Verify UPI ID",
        "processing": "Processing...",
        "confirmBook": "Confirm & Book",
        "noExtraCharges": "No extra charges for cash payments",
        "payAtReception": "Pay at the hospital reception before consultation"
    }
}

def merge_dicts(d1, d2):
    for k, v in d2.items():
        if isinstance(v, dict):
            d1[k] = merge_dicts(d1.get(k, {}), v)
        else:
            if k not in d1:
                d1[k] = v
    return d1

for lang in langs:
    file_path = os.path.join(base_dir, f"{lang}.json")
    if os.path.exists(file_path):
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        # Merge new_keys into data
        data = merge_dicts(data, new_keys)
        
        # Ensure 'Your Journey to' etc are at root if they are used like t('Your Journey to')
        if 'Your Journey to' not in data:
            data['Your Journey to'] = 'Your Journey to'
        if 'Better Care' not in data:
            data['Better Care'] = 'Better Care'
        if 'Starts Here' not in data:
            data['Starts Here'] = 'Starts Here'

        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        print(f"Updated {lang}.json")
