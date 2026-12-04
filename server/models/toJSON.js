export function toJSON(document, result) {
  result.id = result._id.toString();
  delete result._id;
  delete result.__v;
  delete result.passwordHash;
  delete result.titleKey;
  return result;
}
