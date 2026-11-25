import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { Button } from '../components/ui'

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-paper px-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-sage-100 text-forest-800"><Compass className="size-8" /></span>
      <h1 className="mt-4 font-display text-2xl font-bold text-forest-950">Page not found</h1>
      <p className="mt-1 text-sm text-gray-500">The page you are looking for does not exist or has moved.</p>
      <Link to="/" className="mt-6"><Button>Go to DUGTONG</Button></Link>
    </div>
  )
}
