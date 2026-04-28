import os

def update_file(filepath, replacements, ensure_use_language=False):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    if ensure_use_language and 'useLanguage' not in content:
        content = "import { useLanguage } from '../context/LanguageContext';\n" + content
    
    if ensure_use_language and 'const { t } = useLanguage();' not in content:
        # Simple heuristic to insert const { t } = useLanguage()
        lines = content.split('\n')
        for i, line in enumerate(lines):
            if ('export default function' in line or 'export function' in line) and '{' in line:
                lines.insert(i+1, '  const { t } = useLanguage();')
                break
            elif ('const ProfileHeader = (' in line or 'const PersonalDetailsCard = (' in line or 'const EmergencyCard = (' in line or 'const VitalsCard = (' in line or 'const FamilyMembersCard = (' in line):
                if '({ ' in line and 't ' not in line and 't,' not in line:
                    lines[i] = line.replace('({ ', '({ t, ')
        content = '\n'.join(lines)

    for old, new in replacements:
        content = content.replace(old, new)

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)

replacements = [
    ('>PATIENT PROFILE<', '>{t("profile.primaryAccount") || "PATIENT PROFILE"}<'),
    ('>Edit Profile<', '>{t("profile.editProfile")}<'),
    ('>Add Family Member<', '>{t("profile.addMember")}<'),
    ('>Personal Details<', '>{t("profile.title") || "Personal Details"}<'),
    ('label="Phone Number"', 'label={t("profile.phone") || "Phone Number"}'),
    ('label="Email Address"', 'label="Email Address"'),
    ('label="Gender"', 'label={t("profile.gender") || "Gender"}'),
    ('label="Date of Birth"', 'label={t("profile.age") || "Date of Birth"}'),
    ('label="Location"', 'label={t("profile.location") || "Location"}'),
    ('>Emergency Contact<', '>{t("profile.emergencyContact") || "Emergency Contact"}<'),
    ('>Family Members<', '>{t("profile.familyMembers")}<'),
    ('placeholder="Add phone number"', 'placeholder="Add phone number"'),
    ('placeholder="Add email address"', 'placeholder="Add email address"'),
    ('placeholder="Add gender"', 'placeholder="Add gender"'),
    ('placeholder="Add date of birth"', 'placeholder="Add date of birth"'),
    ('placeholder="Add your city"', 'placeholder="Add your city"'),
]

update_file('src/pages/Profile.jsx', replacements, True)
print('Updated Profile.jsx')
