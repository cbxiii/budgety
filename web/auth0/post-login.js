// Deploy in the Budgety tenant only. Grant read:users to the lookup client.
exports.onExecutePostLogin = async (event, api) => {
  if (!event.user.email_verified || !event.user.email) {
    return api.access.deny("Verify your email before you sign in.");
  }
  const base = "https://" + event.secrets.DOMAIN;
  const response = await fetch(base + "/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      client_id: event.secrets.LOOKUP_ID,
      client_secret: event.secrets.LOOKUP_SECRET,
      grant_type: "client_credentials",
      audience: base + "/api/v2/",
    }),
  });
  if (!response.ok) return api.access.deny("Unable to verify account.");
  const { access_token } = await response.json();
  const lookup = await fetch(
    base +
      "/api/v2/users-by-email?email=" +
      encodeURIComponent(event.user.email),
    { headers: { Authorization: "Bearer " + access_token } },
  );
  if (!lookup.ok) return api.access.deny("Unable to verify account.");
  const users = (await lookup.json()).filter((u) => u.email_verified);
  users.sort(
    (a, b) =>
      Date.parse(a.created_at) - Date.parse(b.created_at) ||
      a.user_id.localeCompare(b.user_id),
  );
  if (users[0]?.user_id !== event.user.user_id)
    return api.access.deny(
      "Use your original sign-in method and connect Google from Settings.",
    );
  if (event.user.multifactor?.length) {
    api.multifactor.enable("any", { allowRememberBrowser: false });
  } else if (event.user.app_metadata?.enable_totp === true) {
    api.authentication.enrollWith({ type: "otp" });
  }
};
