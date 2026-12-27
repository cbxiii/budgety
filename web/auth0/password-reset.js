exports.onExecutePostChangePassword = async (event) => {
  const response = await fetch(event.secrets.RESET_URL, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + event.secrets.RESET_EVENT_SECRET,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ sub: event.user.user_id }),
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw Error("Session invalidation failed");
};
