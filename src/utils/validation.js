// Centralized Regex and validation rules for patient application forms

export const validateName = (name) => {
  if (!name || name.trim().length < 2) {
    return 'Name must be at least 2 characters.';
  }
  if (!/^[A-Za-z\s]+$/.test(name)) {
    return 'Name can only contain alphabetic characters and spaces.';
  }
  return null;
};

export const validateMobile = (mobile) => {
  if (!mobile) {
    return 'Mobile number is required.';
  }
  // User explicitly wants exact 10 digits and no symbols
  if (!/^[0-9]{10}$/.test(mobile)) {
    return 'Enter a valid 10-digit mobile number.';
  }
  return null;
};

export const validateAge = (age) => {
  const parsedAge = parseInt(age, 10);
  if (isNaN(parsedAge) || parsedAge < 18 || parsedAge > 80) {
    return 'You must be between 18 and 80 years old.';
  }
  return null;
};

// DOB to Age parser for Profile forms depending heavily on Birthday values
export const calculateAgeFromDOB = (dobString) => {
  if (!dobString) return 0;
  // expects format mm / dd / yyyy or similar
  const dateParts = dobString.match(/\d+/g);
  if (!dateParts || dateParts.length < 3) return 0;
  
  let year = parseInt(dateParts[2], 10);
  let month = parseInt(dateParts[0], 10) - 1;
  let day = parseInt(dateParts[1], 10);

  // If format was accidentally yyyy-mm-dd
  if (dateParts[0].length === 4) {
    year = parseInt(dateParts[0], 10);
    month = parseInt(dateParts[1], 10) - 1;
    day = parseInt(dateParts[2], 10);
  }

  const birthDate = new Date(year, month, day);
  const now = new Date();
  
  let age = now.getFullYear() - birthDate.getFullYear();
  const m = now.getMonth() - birthDate.getMonth();
  
  if (m < 0 || (m === 0 && now.getDate() < birthDate.getDate())) {
    age--;
  }

  return age;
};

export const validatePatientData = ({ name, age, mobile }) => {
  const errors = {};

  if (name !== undefined) {
    const error = validateName(name);
    if (error) errors.name = error;
  }

  if (mobile !== undefined) {
    const error = validateMobile(mobile);
    if (error) errors.mobile = error;
  }

  if (age !== undefined) {
    const error = validateAge(age);
    if (error) errors.age = error;
  }

  return { 
    isValid: Object.keys(errors).length === 0, 
    errors 
  };
};
