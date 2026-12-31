// Checks a contact form message and turns it into a plain text email. Nothing is stored here.
const TOPICS = { score: 'Help with my security score', course: 'A question about the course', bug: 'Something isn’t working', other: 'Something else' };
const one = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim().slice(0, n);
function check(b) {
  const name = one(b?.name, 101), email = one(b?.email, 255), topic = Object.hasOwn(TOPICS, b?.topic) ? b.topic : 'other';
  const message = String(b?.message ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim();
  if (!name) return { error: 'Enter your name.', field: 'cname' };
  if (name.length > 100) return { error: 'Use a name under 100 characters.', field: 'cname' };
  if (email.length > 254 || !/^[^\s@<>,;:"()]+@[^\s@<>,;:"()]+\.[^\s@<>,;:"().]{2,}$/.test(email)) return { error: 'Enter an email address we can reply to, such as name@example.com.', field: 'cmail' };
  if (message.length < 10) return { error: 'Write a little more, so Caleb knows how to help.', field: 'cmsg' };
  if (message.length > 3000) return { error: 'Keep your message under 3,000 characters.', field: 'cmsg' };
  return { name, email, topic, message };
}
const build = (m, env) => ({
  from: env.CONTACT_FROM || 'Security From 0 <onboarding@resend.dev>', to: [env.CONTACT_TO], reply_to: m.email,
  subject: `Security From 0: ${TOPICS[m.topic]}`,
  text: `Name: ${m.name}\nEmail: ${m.email}\nTopic: ${TOPICS[m.topic]}\n\n${m.message}\n\n---\nSent from the contact form. The sender's name and email haven't been verified, so take care with links.`
});
module.exports = { check, build };
