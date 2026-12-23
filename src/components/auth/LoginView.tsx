"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckIcon, GoogleIcon } from "@/components/ui/Icons";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { authClient } from "@/infrastructure/auth/auth-client";

interface LoginViewProps {
  nextPath: string;
  googleEnabled: boolean;
}

type ModoAuth = "login" | "registro";

const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,30}$/;

function traducirErrorAuth(mensaje?: string): string {
  if (!mensaje) return "No se pudo completar el acceso. Intenta de nuevo.";
  const lower = mensaje.toLowerCase();
  if (lower.includes("invalid email or password") || lower.includes("invalid username or password")) {
    return "Correo/usuario o contraseña incorrectos.";
  }
  if (lower.includes("user already exists") || lower.includes("email")) {
    return "Ya existe una cuenta registrada con ese correo.";
  }
  if (lower.includes("username")) {
    return "Ese nombre de usuario ya está ocupado o no es válido.";
  }
  if (lower.includes("password")) {
    return "La contraseña debe tener al menos 8 caracteres.";
  }
  return mensaje;
}

export function LoginView({ nextPath, googleEnabled }: LoginViewProps) {
  const router = useRouter();
  const [modo, setModo] = useState<ModoAuth>("login");
  const [recordarSesion, setRecordarSesion] = useState(true);

  // Login fields
  const [identificador, setIdentificador] = useState("");
  const [passwordLogin, setPasswordLogin] = useState("");

  // Register fields
  const [nombre, setNombre] = useState("");
  const [nombreCasa, setNombreCasa] = useState("");
  const [emailRegistro, setEmailRegistro] = useState("");
  const [usernameRegistro, setUsernameRegistro] = useState("");
  const [passwordRegistro, setPasswordRegistro] = useState("");

  const [cargandoGoogle, setCargandoGoogle] = useState(false);
  const [cargandoForm, setCargandoForm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ocupado = cargandoGoogle || cargandoForm;

  async function handleGoogle() {
    if (!googleEnabled) {
      setError(
        "El acceso con Google aún no está configurado en este entorno. Usa correo y contraseña.",
      );
      return;
    }

    setError(null);
    setCargandoGoogle(true);

    const { error: err } = await authClient.signIn.social({
      provider: "google",
      callbackURL: nextPath,
      newUserCallbackURL: `/bienvenida?next=${encodeURIComponent(nextPath)}`,
    });

    if (err) {
      setError(traducirErrorAuth(err.message));
      setCargandoGoogle(false);
    }
  }

  async function handleLoginSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const idLimpio = identificador.trim();
    if (!idLimpio || !passwordLogin) {
      setError("Ingresa tu correo o usuario y tu contraseña.");
      return;
    }

    setCargandoForm(true);
    try {
      const esCorreo = idLimpio.includes("@");
      const response = esCorreo
        ? await authClient.signIn.email({
            email: idLimpio,
            password: passwordLogin,
            rememberMe: recordarSesion,
          })
        : await authClient.signIn.username({
            username: idLimpio,
            password: passwordLogin,
            rememberMe: recordarSesion,
          });

      if (response.error) {
        setError(traducirErrorAuth(response.error.message));
        setCargandoForm(false);
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Error de conexión al iniciar sesión.");
      setCargandoForm(false);
    }
  }

  async function handleRegistroSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const nombreLimpio = nombre.trim();
    const casaLimpia = nombreCasa.trim();
    const correoLimpio = emailRegistro.trim().toLowerCase();
    const usuarioLimpio = usernameRegistro.trim().toLowerCase();

    if (nombreLimpio.length < 2) {
      setError("Escribe tu nombre (mínimo 2 caracteres).");
      return;
    }

    if (casaLimpia.length < 2 || casaLimpia.length > 80) {
      setError("El nombre de la casa es obligatorio (2 a 80 caracteres).");
      return;
    }

    if (!correoLimpio.includes("@")) {
      setError("Ingresa un correo electrónico válido.");
      return;
    }

    if (usuarioLimpio.length > 0 && !USERNAME_REGEX.test(usuarioLimpio)) {
      setError(
        "El usuario debe tener 3 a 30 letras, números o guion bajo (sin espacios).",
      );
      return;
    }

    if (passwordRegistro.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    setCargandoForm(true);
    try {
      const payload: {
        name: string;
        email: string;
        password: string;
        nombreCasa: string;
        username?: string;
      } = {
        name: nombreLimpio,
        email: correoLimpio,
        password: passwordRegistro,
        nombreCasa: casaLimpia,
      };

      if (usuarioLimpio.length > 0) {
        payload.username = usuarioLimpio;
      }

      const signUpRes = await authClient.signUp.email(
        payload as Parameters<typeof authClient.signUp.email>[0],
      );

      if (signUpRes.error) {
        setError(traducirErrorAuth(signUpRes.error.message));
        setCargandoForm(false);
        return;
      }

      // Si desmarcó "Recordar sesión", re-inicia con rememberMe: false para emitir cookie de sesión efímera
      if (!recordarSesion) {
        await authClient.signIn.email({
          email: correoLimpio,
          password: passwordRegistro,
          rememberMe: false,
        });
      }

      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Error de conexión al crear la cuenta.");
      setCargandoForm(false);
    }
  }

  return (
    <div className="min-h-screen w-full max-w-md mx-auto flex flex-col bg-surface border-x border-outline-variant">
      <header className="bg-surface border-b-2 border-ink px-4 pt-4 pb-3 flex items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl leading-7 font-bold tracking-tight text-on-surface">
            Mi Despensa
          </h1>
          <p className="text-[13px] leading-[18px] text-on-surface-variant">
            Tu alacena y lista de compras familiar
          </p>
        </div>
        <ThemeToggle />
      </header>

      <main className="flex-1 px-4 py-5 flex flex-col gap-4">
        {/* Opción principal: Google OAuth */}
        <section
          aria-label="Acceso rápido"
          className="bg-surface-container-lowest border-2 border-ink rounded-sm p-4"
        >
          <p className="text-[13px] text-on-surface-variant mb-3">
            Entra con un toque para abrir la despensa de tu hogar.
          </p>
          <button
            type="button"
            disabled={ocupado}
            onClick={handleGoogle}
            className="w-full inline-flex items-center justify-center gap-2.5 min-h-12 px-4 py-3 bg-primary text-on-primary border-2 border-ink rounded-sm btn-brutal text-[15px] font-semibold disabled:opacity-60"
          >
            <GoogleIcon className="w-5 h-5 shrink-0" />
            <span>
              {cargandoGoogle ? "Conectando con Google..." : "Continuar con Google"}
            </span>
          </button>
        </section>

        {/* Divisor */}
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-outline-variant" />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-on-surface-variant">
            O CON CORREO / USUARIO
          </span>
          <div className="h-px flex-1 bg-outline-variant" />
        </div>

        {/* Tabs Iniciar sesión / Crear cuenta */}
        <section className="bg-surface-container-lowest border-2 border-ink rounded-sm p-4">
          <div
            role="tablist"
            aria-label="Modo de acceso con contraseña"
            className="grid grid-cols-2 gap-1.5 mb-4"
          >
            <button
              type="button"
              role="tab"
              aria-selected={modo === "login"}
              disabled={ocupado}
              onClick={() => {
                setModo("login");
                setError(null);
              }}
              className={`min-h-11 px-3 py-2 border-2 border-ink rounded-sm btn-brutal font-mono text-xs font-semibold ${
                modo === "login"
                  ? "bg-ink text-surface"
                  : "bg-surface-container-lowest text-on-surface"
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={modo === "registro"}
              disabled={ocupado}
              onClick={() => {
                setModo("registro");
                setError(null);
              }}
              className={`min-h-11 px-3 py-2 border-2 border-ink rounded-sm btn-brutal font-mono text-xs font-semibold ${
                modo === "registro"
                  ? "bg-ink text-surface"
                  : "bg-surface-container-lowest text-on-surface"
              }`}
            >
              Crear cuenta
            </button>
          </div>

          {error ? (
            <p
              role="alert"
              className="mb-3 px-3 py-2 bg-error-container text-on-error-container border border-ink rounded-xs text-[13px] font-medium"
            >
              {error}
            </p>
          ) : null}

          {modo === "login" ? (
            <form onSubmit={handleLoginSubmit} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[14px] font-semibold text-on-surface">
                  Correo o usuario
                </span>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={identificador}
                  onChange={(e) => setIdentificador(e.target.value)}
                  placeholder="tialupita o correo@ejemplo.com"
                  className="w-full min-h-11 px-3 py-2 bg-surface text-on-surface border-2 border-ink rounded-sm text-[15px] focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[14px] font-semibold text-on-surface">
                  Contraseña
                </span>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={passwordLogin}
                  onChange={(e) => setPasswordLogin(e.target.value)}
                  placeholder="Tu contraseña"
                  className="w-full min-h-11 px-3 py-2 bg-surface text-on-surface border-2 border-ink rounded-sm text-[15px] focus:border-primary focus:outline-none"
                />
              </label>

              <button
                type="button"
                role="checkbox"
                aria-checked={recordarSesion}
                onClick={() => setRecordarSesion((prev) => !prev)}
                className="min-h-11 flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-ink rounded-xs"
              >
                <span
                  className={`w-5 h-5 shrink-0 inline-flex items-center justify-center border-2 border-ink rounded-xs ${
                    recordarSesion
                      ? "bg-primary text-on-primary"
                      : "bg-surface"
                  }`}
                >
                  {recordarSesion ? <CheckIcon className="w-3.5 h-3.5" /> : null}
                </span>
                <span className="text-[14px] text-on-surface">
                  Recordar sesión en este celular
                </span>
              </button>

              <button
                type="submit"
                disabled={ocupado}
                className="w-full min-h-12 px-4 py-2.5 bg-surface-container-low text-on-surface border-2 border-ink rounded-sm btn-brutal text-[15px] font-semibold disabled:opacity-60"
              >
                {cargandoForm ? "Entrando..." : "Entrar"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegistroSubmit} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[14px] font-semibold text-on-surface">
                  Nombre de la casa
                </span>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={nombreCasa}
                  onChange={(e) => setNombreCasa(e.target.value)}
                  placeholder="Ej. Casa Tía Lupita"
                  className="w-full min-h-11 px-3 py-2 bg-surface text-on-surface border-2 border-ink rounded-sm text-[15px] focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[14px] font-semibold text-on-surface">
                  Tu nombre
                </span>
                <input
                  type="text"
                  required
                  maxLength={80}
                  autoComplete="name"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Lupita Correa"
                  className="w-full min-h-11 px-3 py-2 bg-surface text-on-surface border-2 border-ink rounded-sm text-[15px] focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[14px] font-semibold text-on-surface">
                  Correo electrónico
                </span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={emailRegistro}
                  onChange={(e) => setEmailRegistro(e.target.value)}
                  placeholder="correo@ejemplo.com"
                  className="w-full min-h-11 px-3 py-2 bg-surface text-on-surface border-2 border-ink rounded-sm text-[15px] focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[14px] font-semibold text-on-surface">
                  Usuario{" "}
                  <span className="font-normal text-on-surface-variant">
                    (opcional)
                  </span>
                </span>
                <input
                  type="text"
                  maxLength={30}
                  autoComplete="username"
                  value={usernameRegistro}
                  onChange={(e) => setUsernameRegistro(e.target.value)}
                  placeholder="Ej. tialupita"
                  className="w-full min-h-11 px-3 py-2 bg-surface text-on-surface border-2 border-ink rounded-sm font-mono text-[14px] focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[14px] font-semibold text-on-surface">
                  Contraseña
                </span>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={passwordRegistro}
                  onChange={(e) => setPasswordRegistro(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  className="w-full min-h-11 px-3 py-2 bg-surface text-on-surface border-2 border-ink rounded-sm text-[15px] focus:border-primary focus:outline-none"
                />
              </label>

              <button
                type="button"
                role="checkbox"
                aria-checked={recordarSesion}
                onClick={() => setRecordarSesion((prev) => !prev)}
                className="min-h-11 flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-ink rounded-xs"
              >
                <span
                  className={`w-5 h-5 shrink-0 inline-flex items-center justify-center border-2 border-ink rounded-xs ${
                    recordarSesion
                      ? "bg-primary text-on-primary"
                      : "bg-surface"
                  }`}
                >
                  {recordarSesion ? <CheckIcon className="w-3.5 h-3.5" /> : null}
                </span>
                <span className="text-[14px] text-on-surface">
                  Recordar sesión en este celular
                </span>
              </button>

              <button
                type="submit"
                disabled={ocupado}
                className="w-full min-h-12 px-4 py-2.5 bg-surface-container-low text-on-surface border-2 border-ink rounded-sm btn-brutal text-[15px] font-semibold disabled:opacity-60"
              >
                {cargandoForm ? "Creando despensa..." : "Crear mi despensa"}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
