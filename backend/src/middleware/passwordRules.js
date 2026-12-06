const { body } = require('express-validator');

// The password rule from sign up (8 to 72 characters, a letter and a digit), reused for
// reset and change password. confirmField must match.
function passwordRules(field, confirmField) {
  return [
    body(field)
      .isString().withMessage('Enter a password.').bail()
      .isLength({ min: 8, max: 72 }).withMessage('Password must be 8 to 72 characters.').bail()
      .matches(/[A-Za-z]/).withMessage('Password needs at least 1 letter.').bail()
      .matches(/\d/).withMessage('Password needs at least 1 digit.'),
    body(confirmField)
      .isString().withMessage('Confirm your password.').bail()
      .custom((value, { req }) => value === req.body[field])
      .withMessage('The two passwords do not match.'),
  ];
}

module.exports = { passwordRules };
