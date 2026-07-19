// FormValidator.js
// Usage: formValidator(value, [rules])
// Example: formValidator(firstName, ['required', 'name', 'min:3'])

// ── Built-in Rules ─────────────────────────────────────────────────────────────
const rules = {

    required: (value, _, label) => {
        if (!value || !String(value).trim()) return `${label} is required`
        return ""
    },

    name: (value) => {
        if (!value) return ""
        if (!/^[A-Za-z\s]+$/.test(value)) return "Only letters and spaces are allowed"
        return ""
    },

    email: (value) => {
        if (!value) return ""
        if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(value)) return "Invalid email address"
        return ""
    },

    phone: (value) => {
        if (!value) return ""
        const clean = String(value).replace(/[\s\-()+.]/g, "")
        if (!/^\d{10,15}$/.test(clean)) return "Enter a valid phone number (10–15 digits)"
        return ""
    },

    // min:3 → minimum length 3
    min: (value, param, label) => {
        if (!value) return ""
        if (String(value).trim().length < Number(param)) return `${label} must be at least ${param} characters`
        return ""
    },

    // max:50 → maximum length 50
    max: (value, param, label) => {
        if (!value) return ""
        if (String(value).trim().length > Number(param)) return `${label} must be at most ${param} characters`
        return ""
    },

    // numeric → only numbers
    numeric: (value) => {
        if (!value) return ""
        if (!/^\d+$/.test(String(value))) return "Only numbers are allowed"
        return ""
    },

    // alpha → only letters (no spaces)
    alpha: (value) => {
        if (!value) return ""
        if (!/^[A-Za-z]+$/.test(value)) return "Only letters are allowed"
        return ""
    },

    // url → valid URL
    url: (value) => {
        if (!value) return ""
        try { new URL(value); return "" }
        catch { return "Invalid URL" }
    },

    // match:otherValue → must match another field (e.g. confirm password)
    match: (value, param, label) => {
        if (value !== param) return `${label} does not match`
        return ""
    },
}

// ── Core Validator ─────────────────────────────────────────────────────────────
/**
 * @param {string} value     - The field value to validate
 * @param {string[]} ruleList - Array of rule names e.g. ['required', 'email']
 * @param {string} label     - Human-readable field label e.g. 'Email Address'
 * @returns {string} First error message found, or "" if valid
 *
 * @example
 * formValidator(email,    ['required', 'email'],       'Email')
 * formValidator(name,     ['required', 'name', 'min:3'], 'First Name')
 * formValidator(phone,    ['required', 'phone'],        'Phone Number')
 * formValidator(pass,     ['required', 'min:8'],        'Password')
 * formValidator(confirm,  [`match:${password}`],        'Confirm Password')
 * formValidator(middleName, ['name'],                   'Middle Name')   // optional field
 */
const formValidator = (value, ruleList = [], label = "Field") => {
    for (const rule of ruleList) {
        const [ruleName, param] = rule.split(":")    // e.g. "min:3" → ["min", "3"]
        const fn = rules[ruleName]
        if (!fn) {
            console.warn(`formValidator: unknown rule "${ruleName}"`)
            continue
        }
        const error = fn(value, param, label)
        if (error) return error   // return first error found
    }
    return ""   // all rules passed
}

export default formValidator


// ── Preset Validators (optional shortcuts) ─────────────────────────────────────
// Import these directly if you want named shorthand validators

export const validators = {
    firstName:   (v) => formValidator(v, ['required', 'name', 'min:3'], 'First Name'),
    middleName:  (v) => formValidator(v, ['name'],                       'Middle Name'),
    lastName:    (v) => formValidator(v, ['name'],                       'Last Name'),
    email:       (v) => formValidator(v, ['required', 'email'],          'Email'),
    phone:       (v) => formValidator(v, ['required', 'phone'],          'Phone Number'),
    password:    (v) => formValidator(v, ['required', 'min:8'],          'Password'),
    gender:      (v) => formValidator(v, ['required'],                   'Gender'),
    role:        (v) => formValidator(v, ['required'],                   'User Role'),
    company:     (v) => formValidator(v, ['required'],                   'Company'),
    department:  (v) => formValidator(v, ['required'],                   'Department'),
    designation: (v) => formValidator(v, ['required'],                   'Designation'),
    criticalskill: (v)=>formValidator(v, ['required'],                   'Critical Skill'),
    jobtitle:     (v)=> formValidator(v, ['required'],                   'Job Title'),
    jobdescription:(v)=>formValidator(v, ['required'],                    'Job Description'),
    section:     (v) => formValidator(v, ['required'],                    'Section'),
    company:     (v) => formValidator(v, ['required'],                    'Company'),
    location:    (v) => formValidator(v, ['required'],                     'Location'),
    noofvacancy: (v) => formValidator(v, ['required'],                      'No Of Vacancy'),
    startdate:   (v) => formValidator(v, ['required'],                      'Start Date'),
    enddate:     (v) => formValidator(v, ['required'],                      'End Date'),
    ctcfrom:     (v) => formValidator(v, ['required'],                      'CTC From'),
    ctcto:       (v) => formValidator(v, ['required'],                      'CTC To'),
    expyear:     (v) => formValidator(v, ['required'],                      'Experience Year'),
    intervieW_ROUNDS:(v) => formValidator(v, ['required'],                      'Interview Rounds'),
    interviewer: (v) => formValidator(v, ['required'],                      'Interviewer'),
    confirmPass: (v, original) => formValidator(v, [`match:${original}`], 'Confirm Password'),
}