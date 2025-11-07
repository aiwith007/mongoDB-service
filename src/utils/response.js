exports.success = (res, message, data = {}) => {
  return res.status(200).json({
    success: true,
    message,
    data,
  });
};

exports.error = (res, message, code = 400, details = null) => {
  return res.status(code).json({
    success: false,
    message,
    details,
  });
};
