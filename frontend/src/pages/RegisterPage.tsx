import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { authApi } from '../services/api'
import { socketService } from '../services/socket'
import { useAuthStore } from '../store/authStore'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'

export default function RegisterPage() {
  const navigate = useNavigate()
  const login    = useAuthStore((s) => s.login)

  const [form, setForm]     = useState({ username: '', email: '', password: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)

  const set = (field: string, value: string) =>
    setForm((f) => ({ ...f, [field]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})
    setLoading(true)

    try {
      const { data } = await authApi.register(form.username, form.email, form.password)
      login(data.token, data.userId, data.username)
      await socketService.connect(data.token)
      navigate('/lobby')
    } catch (err: any) {
      const data = err.response?.data
      if (data?.errors) setErrors(data.errors)
      else setErrors({ general: data?.error ?? 'Error al registrarse' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <div className="text-center mb-8">
          <div className="text-6xl mb-3">🪢</div>
          <h1 className="text-3xl font-bold text-white">Hangman</h1>
          <p className="text-slate-400 mt-1">Creá tu cuenta</p>
        </div>

        <div className="card">
          <h2 className="text-xl font-semibold mb-6">Registro</h2>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              label="Usuario"
              placeholder="min. 3 caracteres"
              value={form.username}
              onChange={(e) => set('username', e.target.value)}
              error={errors.username}
              required
            />
            <Input
              label="Email"
              type="email"
              placeholder="vos@mail.com"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
              error={errors.email}
              required
            />
            <Input
              label="Contraseña"
              type="password"
              placeholder="min. 6 caracteres"
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              error={errors.password}
              required
            />

            {errors.general && (
              <motion.p
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="text-sm text-red-400 bg-red-950/40 border border-red-900 rounded-lg px-3 py-2"
              >
                {errors.general}
              </motion.p>
            )}

            <Button type="submit" loading={loading} className="w-full mt-2">
              Crear cuenta
            </Button>
          </form>
        </div>

        <p className="text-center text-slate-500 text-sm mt-4">
          ¿Ya tenés cuenta?{' '}
          <Link to="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">
            Iniciá sesión
          </Link>
        </p>
      </motion.div>
    </div>
  )
}
