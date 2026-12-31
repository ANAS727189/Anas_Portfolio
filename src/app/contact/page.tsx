import { generateMetadata as getMeta } from '@/config/Meta'
import ContactForm from './ContactForm'

export const metadata = getMeta('/contact')

export default function ContactPage() {
  return <ContactForm />
}
