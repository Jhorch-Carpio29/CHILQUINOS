import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AccountInput } from "@chaski/contracts";
import { api } from "../../api/client";
import { Avatar } from "../../shared/ui/Avatar";
import { Icon } from "../../shared/ui/Icon";
import { RoleBadges } from "../../shared/ui/RoleBadge";
import { ROLE_INFO, mainRole, sortRoles } from "../../shared/roles";
import { SignInPrompt } from "../../shared/SignInPrompt";
import { formatDate } from "../../shared/dates";
import { useSession } from "../auth/useSession";
import { toSquareJpeg } from "./resizeImage";
import { useAccount } from "./useAccount";

export function AccountPage() {
  const { user, loading, hasRole } = useSession();
  const { account, displayName } = useAccount();
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<AccountInput>({ name: null, bio: null, community: null });

  useEffect(() => {
    if (account) setForm({ name: account.name, bio: account.bio, community: account.community });
  }, [account]);

  const refresh = () => {
    for (const key of ["account", "mentors", "mentor", "my-mentor", "admin-users"]) qc.invalidateQueries({ queryKey: [key] });
  };
  const save = useMutation({ mutationFn: api.saveAccount, onSuccess: refresh });
  const upload = useMutation({ mutationFn: async (file: File) => api.uploadAvatar(await toSquareJpeg(file)), onSuccess: refresh });
  const remove = useMutation({ mutationFn: api.removeAvatar, onSuccess: refresh });

  if (loading) return <p>Cargando…</p>;
  if (!user) return <SignInPrompt text="Ingresa para ver tu perfil." />;
  const busy = upload.isPending || remove.isPending;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="card overflow-hidden p-0">
        <div className={`h-28 bg-gradient-to-r ${ROLE_INFO[mainRole(user.roles)].band}`} />
        <div className="flex flex-col items-center gap-4 px-6 pb-6 text-center sm:flex-row sm:items-end sm:text-left">
          <div className="relative -mt-14">
            <Avatar src={account?.avatarUrl} name={displayName} size="lg" className="ring-4 ring-white" />
            <button
              type="button"
              aria-label="Cambiar foto"
              disabled={busy || !account?.photosEnabled}
              onClick={() => input.current?.click()}
              className="absolute bottom-0 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-clay text-white shadow disabled:opacity-50"
            >
              <Icon name="camera" className="h-4 w-4" />
            </button>
            <input
              ref={input}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) upload.mutate(file);
                e.target.value = "";
              }}
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="truncate text-2xl font-extrabold">{displayName}</h1>
            <p className="truncate text-sm text-stone-500">{user.email} · desde {formatDate(user.createdAt)}</p>
            <div className="flex justify-center sm:justify-start"><RoleBadges roles={user.roles} /></div>
          </div>
          {account?.avatarUrl && <button className="btn-ghost" disabled={busy} onClick={() => remove.mutate()}>Quitar foto</button>}
        </div>
        <div aria-live="polite" className="px-6 pb-4 text-sm empty:hidden">
          {upload.isPending && <p className="text-stone-500">Subiendo tu foto…</p>}
          {upload.isError && <p className="text-red-700">{upload.error.message}</p>}
          {upload.isSuccess && <p className="text-green-700">Foto guardada.{hasRole("mentor") && " Si tu perfil de mentor estaba publicado, vuelve a revisión."}</p>}
          {account && !account.photosEnabled && <p className="text-amber-800">La subida de fotos estará disponible pronto.</p>}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <form className="card space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(form); }}>
          <h2 className="text-lg font-bold">Mis datos</h2>
          <label className="label">
            Nombre y apellido
            <input className="input" minLength={2} maxLength={80} value={form.name ?? ""} onChange={(e) => setForm({ ...form, name: e.target.value || null })} />
          </label>
          <label className="label">
            Comunidad o anexo
            <input className="input" maxLength={80} placeholder="Chilcas, …" value={form.community ?? ""} onChange={(e) => setForm({ ...form, community: e.target.value || null })} />
          </label>
          <label className="label">
            Sobre mí
            <textarea className="input min-h-28" maxLength={500} placeholder="Qué te gusta, qué quieres lograr…" value={form.bio ?? ""} onChange={(e) => setForm({ ...form, bio: e.target.value || null })} />
          </label>
          {save.isError && <p className="text-sm text-red-700">{save.error.message}</p>}
          {save.isSuccess && <p className="text-sm text-green-700">Cambios guardados.</p>}
          <button className="btn" disabled={save.isPending}>Guardar cambios</button>
        </form>

        <aside className="space-y-4">
          <section className="card">
            <h2 className="font-bold">Lo que puedes hacer</h2>
            <ul className="mt-3 space-y-3">
              {sortRoles(user.roles).map((r) => (
                <li key={r}>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_INFO[r].badge}`}>{ROLE_INFO[r].label}</span>
                  <p className="mt-1 text-sm text-stone-600">{ROLE_INFO[r].does}</p>
                </li>
              ))}
            </ul>
          </section>
          {hasRole("joven") && <Link to="/mi-ruta" className="card-link"><strong>Datos para mi ruta →</strong><p className="mt-1 text-sm text-stone-600">Intereses, presupuesto y año de nacimiento.</p></Link>}
          {hasRole("joven", "mentor") && <Link to="/ser-mentor" className="card-link"><strong>{hasRole("mentor") ? "Mi perfil de mentor →" : "¿Ya estudias una carrera? Sé mentor →"}</strong><p className="mt-1 text-sm text-stone-600">Para mayores de edad que quieran orientar.</p></Link>}
          <Link to="/ingresar" search={{ modo: "recuperar" }} className="card-link"><strong>Cambiar mi contraseña →</strong><p className="mt-1 text-sm text-stone-600">Te enviamos un código a tu correo.</p></Link>
          <p className="text-xs text-stone-500">Privacidad: tu foto solo la ven tú y el administrador. Si eres mentor aprobado, es pública.</p>
        </aside>
      </div>
    </div>
  );
}
