const FormValidation = (fieldName, value) => {

    const nameRegex = /^[A-Za-z\s]+$/;
    switch (fieldName) {

        case "firstname":

            if (!value || !value.trim()) {
                return "First name is required";
            }
             // Only alphabets and spaces
            
        
            if (!nameRegex.test(value)) {
                return "Only characters and spaces are allowed";
            }
            if (value.length < 3) {
                return "First name must be at least 3 characters";
            }

            return "";

        case "middlename":

           // if (!value || !value.trim()) {
           //     return "Middle name is required";
           // }
             // Only alphabets and spaces
            
        
            if (!nameRegex.test(value)) {
                return "Only characters and spaces are allowed";
            }
            return "";

        case "lastname":

           // if (!value || !value.trim()) {
           //     return "Last name is required";
           // }
             // Only alphabets and spaces
            
            if (!nameRegex.test(value)) {
                return "Only characters and spaces are allowed";
            }
            return "";

        case "email":

            if (!value || !value.trim()) {
                return "Email is required";
            }

            const emailRegex =
                /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

            if (!emailRegex.test(value)) {
                return "Invalid email address";
            }

            return "";
        case "gender":
            if (!value || !value.trim()) {
                return "Gender is required";
            }
            return "";
        case "role":
            if (!value || !value.trim()) {
                return "Role is required";
            }
            return "";
        default:
            return "";
    }
};

export default FormValidation;