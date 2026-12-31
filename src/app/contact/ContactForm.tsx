"use client";
import React, { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import BackButton from '@/components/BackButton'
import { Send, Mail, Phone, MessageSquare, User } from 'lucide-react'
import { toast } from 'sonner'
import site from '@/data/content/site'
import { describeSendError, mailtoLink, sendContactMessage } from '@/app/contact/sendContactMessage'
import Honeypot from '@/app/contact/Honeypot'


const ContactForm = () => {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    message: ''
  })

  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const honeypot = useRef<HTMLInputElement>(null)
  const [result, setResult] = useState<'sent' | 'failed' | null>(null)
  const [errorText, setErrorText] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setResult(null)
    try {
      await sendContactMessage(formData, honeypot.current?.checked ? 'bot' : '')
      setResult('sent')
      setFormData({ name: '', phone: '', email: '', message: '' })
      toast('Message sent!')
    } catch (error) {
      console.error('Contact form error:', error)
      setResult('failed')
      setErrorText(describeSendError(error))
      toast('Failed to send')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="bg-white dark:bg-black text-gray-900 dark:text-white py-16">
      <div className="max-w-4xl mx-auto px-4">
        <BackButton className="mb-6" />

        {/* Header */}
        <div className="text-center mb-12">
          <p className="text-lg text-blue-500 dark:text-blue-400 font-semibold mb-2">
            Let's Connect
          </p>
          <h2 className="text-4xl font-bold mb-4 text-gray-900 dark:text-white">
            Contact
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Get in touch with me. I will get back to you as soon as possible.
          </p>
        </div>

        {/* Contact Cards */}
        <div className="grid md:grid-cols-2 gap-8 mb-12">
          {/* Contact Info Card */}
          <div className="rounded-2xl p-[1px] bg-gray-200 dark:bg-black">
            <div className="bg-white dark:bg-black rounded-2xl p-8 h-full shadow-md dark:shadow-none">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-blue-500/10 dark:bg-blue-400/10 rounded-lg">
                  <Mail aria-hidden="true" className="h-6 w-6 text-blue-500 dark:text-blue-400" />
                </div>
                <h3 className="text-2xl font-semibold">Let's Talk</h3>
              </div>
              
              <p className="text-gray-600 dark:text-gray-400 mb-6 leading-relaxed">
                Whether you have a project in mind, want to collaborate, or just want to say hello, 
                I'd love to hear from you. Let's create something amazing together!
              </p>
              
              <div className="space-y-4">
                <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                  <Mail aria-hidden="true" className="h-5 w-5" />
                  <span className="break-all">{site.contact.email}</span>
                </div>
                <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                  <Phone aria-hidden="true" className="h-5 w-5" />
                  <span>{site.contact.phone}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Form Card */}
          <div className="rounded-2xl p-[1px] bg-gray-200 dark:bg-black">
            <div className="bg-white dark:bg-black rounded-2xl p-8 h-full shadow-md dark:shadow-none">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-green-500/10 dark:bg-green-400/10 rounded-lg">
                  <MessageSquare aria-hidden="true" className="h-6 w-6 text-green-500 dark:text-green-400" />
                </div>
                <h3 className="text-2xl font-semibold">Send me a message</h3>
              </div>
              
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Fill out the form below and I will get back to you as soon as possible.
              </p>

              <form onSubmit={handleSubmit} className="space-y-6">
                <Honeypot ref={honeypot} />
                {/* Name Field */}
                <div className="space-y-2">
                  <Label 
                    htmlFor="name" 
                    className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2"
                  >
                    <User aria-hidden="true" className="h-4 w-4" />
                    Full Name
                  </Label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Your full name"
                    className="w-full bg-gray-50 dark:bg-black border-gray-300 dark:border-gray-600 focus:border-blue-500 dark:focus:border-blue-400 rounded-lg"
                  />
                </div>

                {/* Phone and Email Row */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label 
                      htmlFor="phone" 
                      className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2"
                    >
                      <Phone aria-hidden="true" className="h-4 w-4" />
                      Phone Number
                    </Label>
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="Your phone number"
                      className="w-full bg-gray-50 dark:bg-black border-gray-300 dark:border-gray-600 focus:border-blue-500 dark:focus:border-blue-400 rounded-lg"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label 
                      htmlFor="email" 
                      className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2"
                    >
                      <Mail aria-hidden="true" className="h-4 w-4" />
                      Email Address
                    </Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Your email"
                      className="w-full bg-gray-50 dark:bg-black border-gray-300 dark:border-gray-600 focus:border-blue-500 dark:focus:border-blue-400 rounded-lg"
                    />
                  </div>
                </div>

                {/* Message Field */}
                <div className="space-y-2">
                  <Label 
                    htmlFor="message" 
                    className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2"
                  >
                    <MessageSquare aria-hidden="true" className="h-4 w-4" />
                    Message
                  </Label>
                  <Textarea
                    id="message"
                    name="message"
                    required
                    value={formData.message}
                    onChange={handleInputChange}
                    placeholder="Tell me about your project, ideas, or just say hello..."
                    rows={5}
                    className="w-full bg-gray-50 dark:bg-black border-gray-300 dark:border-gray-600 focus:border-blue-500 dark:focus:border-blue-400 rounded-lg resize-none"
                  />
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2 px-6 py-6 text-lg dark:bg-white dark:text-black bg-black text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-current border-t-transparent" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send aria-hidden="true" className="h-5 w-5" />
                      Send Message
                    </>
                  )}
                </Button>

                <p role="status" className="text-sm text-gray-600 dark:text-gray-400">
                  {result === 'sent' && 'Message sent. I will get back to you.'}
                  {result === 'failed' && (
                    <span className="text-rose-600 dark:text-rose-400">
                      Your message was not sent. {errorText}{' '}
                      <a className="underline font-medium" href={mailtoLink(formData)}>
                        Send it from your email app instead
                      </a>{' '}
                      (your text is filled in), or write to {site.contact.email}.
                    </span>
                  )}
                </p>
              </form>
            </div>
          </div>
        </div>

        {/* Footer Message */}
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-400 text-lg">
            Prefer a different way to connect? Find me on{" "}
            <a 
              href="https://x.com/Anas_is_me"
            target="_blank"
            rel="noopener noreferrer"
              className="text-blue-500 dark:text-blue-400 hover:underline font-medium"
            >
              social media
            </a>{" "}
            or{" "}
            <a
              href={`mailto:${site.contact.email}`}
              className="text-blue-500 dark:text-blue-400 hover:underline font-medium"
            >
              drop me a line directly
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  )
}

export default ContactForm
