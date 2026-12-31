import emailjs, { EmailJSResponseStatus } from '@emailjs/browser'
import site from '@/data/content/site'

export interface ContactMessage {
  name: string
  phone: string
  email: string
  message: string
}

/** Shared by the landing section and /contact. Throws if the message was not sent. */
export async function sendContactMessage(form: ContactMessage, honeypot: string) {
  if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
    throw new Error('Name, email and message cannot be blank.')
  }
  // Only bots tick the hidden field; let them believe it went through.
  if (honeypot) return

  const service = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID
  const template = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID
  const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY
  if (!service || !template || !publicKey) throw new Error('The contact form is not configured.')

  await emailjs.send(
    service,
    template,
    {
      from_name: form.name,
      from_email: form.email,
      phone: form.phone,
      subject: 'Portfolio Contact Form',
      message: form.message,
    },
    { publicKey }
  )
}

/** Human-readable reason for a failed send, including what EmailJS said. */
export function describeSendError(error: unknown) {
  if (error instanceof EmailJSResponseStatus) {
    return error.status
      ? `The email service returned ${error.status}: ${error.text}`
      : 'The email service could not be reached. Check your connection or ad blocker.'
  }
  // fetch() throws a TypeError when offline or blocked.
  if (error instanceof TypeError) return 'The email service could not be reached. Check your connection or ad blocker.'
  return error instanceof Error ? error.message : 'Unknown error.'
}

/** Opens the visitor's mail app with what they typed. */
export function mailtoLink({ name, phone, email, message }: ContactMessage) {
  const body = `${message}\n\n${[name, email, phone].filter((v) => v.trim()).join('\n')}`
  return `mailto:${site.contact.email}?subject=${encodeURIComponent('Portfolio Contact Form')}&body=${encodeURIComponent(body)}`
}
