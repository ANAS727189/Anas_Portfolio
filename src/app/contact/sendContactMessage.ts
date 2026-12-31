import emailjs from 'emailjs-com'

export interface ContactMessage {
  name: string
  phone: string
  email: string
  message: string
}

/** Shared by the landing section and /contact. Throws if the message was not sent. */
export async function sendContactMessage(form: ContactMessage, honeypot: string) {
  // Only bots fill the hidden field; let them believe it went through.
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
    publicKey
  )
}
