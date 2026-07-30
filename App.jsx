import React, { useState, useEffect, useRef } from "react";
import {
  Shield, Lock, Eye, EyeOff, Fingerprint, Home, Search, FolderOpen,
  FileText, Settings, Bell, ChevronRight, ChevronLeft, Plus, Menu,
  User, LogOut, Globe, Palette, Trash2, Instagram, Mail, X, Check,
  Upload, Image as ImageIcon, Video, File as FileIconLucide, Folder,
  MoreVertical, Star, Share2, FolderInput, Download, Heart, StickyNote
} from "lucide-react";

/* ============ CONFIG SUPABASE ============ */
const SUPABASE_URL = "https://jfixgdsrxntjdsctbwda.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_KXxAyQIbCL_YU_ped9D6mw_0YT81C3T";

async function sbAuth(path, body) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || data.msg || "Erro de autenticação");
  return data;
}

async function sbRest(path, { method = "GET", token, body } = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
      Prefer: "return=representation",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Erro ao acessar o banco");
  }
  return res.status === 204 ? null : res.json();
}

async function sbUpdatePassword(token, newPassword) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ password: newPassword }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || data.msg || "Erro ao trocar a senha");
  return data;
}

async function sbStorageUpload(token, bucket, path, file) {
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${bucket}/${path}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
      "Content-Type": file.type || "application/octet-stream",
      "x-upsert": "true",
    },
    body: file,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Erro ao enviar arquivo");
  return data;
}

async function sbStorageSignedUrl(token, bucket, path) {
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/${bucket}/${path}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ expiresIn: 3600 }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Erro ao gerar link do arquivo");
  return `${SUPABASE_URL}/storage/v1${data.signedURL}`;
}

/* ============ CRIPTOGRAFIA SIMPLES (client-side) ============
   Ofuscação leve com a senha mestre do usuário antes de enviar ao banco.
   Para produção real, trocar por AES-GCM (Web Crypto API) com chave
   derivada da senha mestre via PBKDF2. */
function xorEncrypt(text, key) {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    out += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return btoa(unescape(encodeURIComponent(out)));
}
function xorDecrypt(cipher, key) {
  const text = decodeURIComponent(escape(atob(cipher)));
  let out = "";
  for (let i = 0; i < text.length; i++) {
    out += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return out;
}

/* ============ TOKENS DE DESIGN ============ */
const T = {
  bg: "#0b0810",
  bgGrad: "linear-gradient(180deg,#120a1c 0%,#0b0810 60%)",
  card: "#171021",
  cardBorder: "1px solid rgba(168,85,247,0.15)",
  purple: "#8b3ff5",
  purpleGrad: "linear-gradient(135deg,#8b3ff5 0%,#c026d3 100%)",
  text: "#f5f3f7",
  sub: "#9b93a8",
  danger: "#f04d4d",
  radius: 18,
};

const btnStyle = {
  width: "100%", padding: "14px", borderRadius: 12, border: "none",
  background: T.purpleGrad, color: "#fff", fontWeight: 600, fontSize: 15,
  cursor: "pointer", boxShadow: "0 6px 20px rgba(139,63,245,0.35)",
};
const inputWrap = {
  display: "flex", alignItems: "center", background: "#1c1526",
  border: T.cardBorder, borderRadius: 12, padding: "12px 14px", marginBottom: 14,
};
const input = {
  background: "transparent", border: "none", outline: "none", color: T.text,
  fontSize: 14, width: "100%", marginLeft: 8,
};
const label = { color: T.sub, fontSize: 12, marginBottom: 6, display: "block" };
const screenBase = {
  minHeight: 600, background: T.bgGrad, color: T.text, padding: 20,
  fontFamily: "'Inter', system-ui, sans-serif", display: "flex", flexDirection: "column",
};

function TopBar({ title, onBack, right }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {onBack && <ChevronLeft size={22} onClick={onBack} style={{ cursor: "pointer" }} />}
        <span style={{ fontSize: 16, fontWeight: 600 }}>{title}</span>
      </div>
      {right}
    </div>
  );
}

function PrimaryButton({ children, onClick, disabled, loading }) {
  return (
    <button style={{ ...btnStyle, opacity: disabled ? 0.6 : 1 }} onClick={onClick} disabled={disabled}>
      {loading ? "Aguarde..." : children}
    </button>
  );
}

function Field({ icon, placeholder, value, onChange, type = "text", toggle }) {
  const [show, setShow] = useState(false);
  const realType = toggle ? (show ? "text" : "password") : type;
  return (
    <div>
      {placeholder && <span style={label}>{placeholder}</span>}
      <div style={inputWrap}>
        {icon}
        <input
          style={input}
          type={realType}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
        {toggle && (
          <span onClick={() => setShow(!show)} style={{ cursor: "pointer", color: T.sub }}>
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </span>
        )}
      </div>
    </div>
  );
}

/* ============ TELAS ============ */

function LoginScreen({ go, doLogin, err, loading }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  return (
    <div style={screenBase}>
      <div style={{ textAlign: "center", marginTop: 30, marginBottom: 30 }}>
        <div style={{
          width: 70, height: 70, borderRadius: 20, background: T.purpleGrad,
          display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px",
          boxShadow: "0 0 40px rgba(139,63,245,0.5)",
        }}>
          <Shield size={34} color="#fff" />
        </div>
        <h2 style={{ margin: 0 }}>Bem-vindo de volta!</h2>
        <p style={{ color: T.sub, fontSize: 13 }}>Acesse sua conta para continuar</p>
      </div>
      <Field icon={<Mail size={16} color={T.sub} />} placeholder="E-mail" value={email} onChange={setEmail} />
      <Field icon={<Lock size={16} color={T.sub} />} placeholder="Senha" value={senha} onChange={setSenha} toggle />
      <p style={{ textAlign: "right", fontSize: 12, color: T.purple, cursor: "pointer", margin: "-8px 0 16px" }}
        onClick={() => go("forgotPassword")}>
        Esqueceu a senha?
      </p>
      {err && <p style={{ color: T.danger, fontSize: 13 }}>{err}</p>}
      <PrimaryButton onClick={() => doLogin(email, senha)} loading={loading}>Entrar</PrimaryButton>
      <p style={{ textAlign: "center", color: T.sub, fontSize: 13, marginTop: 18 }}>
        Não tem uma conta?{" "}
        <span style={{ color: T.purple, cursor: "pointer" }} onClick={() => go("signup")}>Cadastre-se</span>
      </p>
    </div>
  );
}

function SignupScreen({ go, doSignup, err, loading }) {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [conf, setConf] = useState("");
  return (
    <div style={screenBase}>
      <TopBar title="Cadastro" onBack={() => go("login")} />
      <h2 style={{ margin: "0 0 4px" }}>Crie sua conta</h2>
      <p style={{ color: T.sub, fontSize: 13, marginBottom: 20 }}>É rápido e seguro</p>
      <Field icon={<User size={16} color={T.sub} />} placeholder="Nome completo" value={nome} onChange={setNome} />
      <Field icon={<Mail size={16} color={T.sub} />} placeholder="E-mail" value={email} onChange={setEmail} />
      <Field icon={<Lock size={16} color={T.sub} />} placeholder="Senha" value={senha} onChange={setSenha} toggle />
      <Field icon={<Lock size={16} color={T.sub} />} placeholder="Confirmar senha" value={conf} onChange={setConf} toggle />
      {err && <p style={{ color: T.danger, fontSize: 13 }}>{err}</p>}
      <div style={{ marginBottom: 8 }} />
      <PrimaryButton
        onClick={() => senha === conf ? doSignup(nome, email, senha) : null}
        loading={loading}
      >
        Cadastrar
      </PrimaryButton>
      {senha && conf && senha !== conf && (
        <p style={{ color: T.danger, fontSize: 12, marginTop: 8 }}>As senhas não coincidem.</p>
      )}
      <p style={{ textAlign: "center", color: T.sub, fontSize: 13, marginTop: 18 }}>
        Já tem uma conta?{" "}
        <span style={{ color: T.purple, cursor: "pointer" }} onClick={() => go("login")}>Entrar</span>
      </p>
    </div>
  );
}

function ForgotPasswordScreen({ go, sendCode, err, loading }) {
  const [email, setEmail] = useState("");
  return (
    <div style={screenBase}>
      <TopBar title="Recuperar senha" onBack={() => go("login")} />
      <div style={{ textAlign: "center", marginTop: 10, marginBottom: 24 }}>
        <div style={{
          width: 74, height: 74, borderRadius: 20, background: "rgba(139,63,245,0.15)",
          border: "1px solid rgba(139,63,245,0.3)", margin: "0 auto 18px",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Mail size={30} color={T.purple} />
        </div>
        <h2 style={{ margin: "0 0 4px" }}>Esqueceu sua senha?</h2>
        <p style={{ color: T.sub, fontSize: 13 }}>Sem problemas! Vamos te ajudar.</p>
      </div>
      <Field icon={<Mail size={16} color={T.sub} />} placeholder="E-mail" value={email} onChange={setEmail} />
      {err && <p style={{ color: T.danger, fontSize: 13 }}>{err}</p>}
      <p style={{ color: T.sub, fontSize: 12, marginBottom: 16 }}>
        Enviaremos um código de 6 dígitos para o seu e-mail.
      </p>
      <PrimaryButton loading={loading} onClick={() => email && sendCode(email)}>
        Enviar código
      </PrimaryButton>
      <p style={{ textAlign: "center", color: T.sub, fontSize: 13, marginTop: 18 }}>
        Lembrou da senha?{" "}
        <span style={{ color: T.purple, cursor: "pointer" }} onClick={() => go("login")}>Entrar</span>
      </p>
    </div>
  );
}

function VerifyCodeScreen({ go, email, verifyCode, resendCode, err, loading, cooldown }) {
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  function setDigit(i, v) {
    if (!/^[0-9]?$/.test(v)) return;
    const next = [...digits];
    next[i] = v;
    setDigits(next);
    if (v && i < 5) document.getElementById(`code-${i + 1}`)?.focus();
  }
  return (
    <div style={screenBase}>
      <TopBar title="Confirmar código" onBack={() => go("forgotPassword")} />
      <div style={{ textAlign: "center", marginTop: 10, marginBottom: 26 }}>
        <h2 style={{ margin: "0 0 4px" }}>Digite o código</h2>
        <p style={{ color: T.sub, fontSize: 13 }}>Enviamos para<br />{email}</p>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
        {digits.map((d, i) => (
          <input
            key={i}
            id={`code-${i}`}
            value={d}
            onChange={(e) => setDigit(i, e.target.value)}
            maxLength={1}
            style={{
              width: 40, height: 48, textAlign: "center", fontSize: 18, borderRadius: 10,
              background: "#1c1526", border: T.cardBorder, color: T.text, outline: "none",
            }}
          />
        ))}
      </div>
      {err && <p style={{ color: T.danger, fontSize: 13 }}>{err}</p>}
      <PrimaryButton loading={loading} onClick={() => verifyCode(digits.join(""))}>
        Confirmar
      </PrimaryButton>
      <p style={{ textAlign: "center", color: T.sub, fontSize: 13, marginTop: 18 }}>
        Não recebeu o código?{" "}
        <span
          style={{ color: cooldown > 0 ? T.sub : T.purple, cursor: cooldown > 0 ? "default" : "pointer" }}
          onClick={() => cooldown === 0 && resendCode()}
        >
          Reenviar código {cooldown > 0 ? `(00:${String(cooldown).padStart(2, "0")})` : ""}
        </span>
      </p>
    </div>
  );
}

function NewPasswordScreen({ go, resetToken, saveNewPassword, err, loading }) {
  const [senha, setSenha] = useState("");
  const [conf, setConf] = useState("");
  const forca = senha.length >= 10 ? "Forte" : senha.length >= 6 ? "Média" : senha ? "Fraca" : "";
  const forcaCor = forca === "Forte" ? "#22c55e" : forca === "Média" ? "#eab308" : T.danger;
  return (
    <div style={screenBase}>
      <TopBar title="Nova senha" onBack={() => go("login")} />
      <h2 style={{ margin: "10px 0 4px" }}>Crie uma nova senha</h2>
      <p style={{ color: T.sub, fontSize: 13, marginBottom: 20 }}>Sua nova senha deve ser forte</p>
      <Field icon={<Lock size={16} color={T.sub} />} placeholder="Nova senha" value={senha} onChange={setSenha} toggle />
      {senha && (
        <p style={{ fontSize: 12, marginTop: -8, marginBottom: 14 }}>
          Força da senha: <span style={{ color: forcaCor, fontWeight: 600 }}>{forca}</span>
        </p>
      )}
      <Field icon={<Lock size={16} color={T.sub} />} placeholder="Confirmar nova senha" value={conf} onChange={setConf} toggle />
      {err && <p style={{ color: T.danger, fontSize: 13 }}>{err}</p>}
      {senha && conf && senha !== conf && (
        <p style={{ color: T.danger, fontSize: 12 }}>As senhas não coincidem.</p>
      )}
      <div style={{ flex: 1 }} />
      <PrimaryButton
        loading={loading}
        onClick={() => senha && senha === conf && saveNewPassword(senha)}
      >
        Redefinir senha
      </PrimaryButton>
    </div>
  );
}

function HomeScreen({ go, user, itemCount, openProfile }) {
  const primeiroNome = (user?.email || "Usuário").split("@")[0];
  return (
    <div style={screenBase}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 26 }}>
        <div>
          <p style={{ color: T.purple, fontSize: 14, fontWeight: 700, margin: 0, letterSpacing: 0.2 }}>Olá, {primeiroNome}!</p>
          <p style={{ fontWeight: 600, margin: 0 }}>Tudo seguro por aqui</p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <Bell size={20} />
          <div onClick={openProfile} style={{
            width: 34, height: 34, borderRadius: "50%", background: T.purpleGrad,
            display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
          }}>
            <User size={16} color="#fff" />
          </div>
        </div>
      </div>

      <div style={{ background: T.card, border: T.cardBorder, borderRadius: T.radius, padding: 16, marginBottom: 20 }}>
        <p style={{ color: T.sub, fontSize: 12, margin: "0 0 6px" }}>Itens guardados no cofre</p>
        <p style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>{itemCount}</p>
      </div>

      <p style={{ color: T.sub, fontSize: 13, marginBottom: 10 }}>Acesso rápido</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
        <QuickTile icon={<ImageIcon size={18} />} title="Galeria" sub="Fotos e vídeos" onClick={() => go("gallery")} />
        <QuickTile icon={<Lock size={18} />} title="Senhas" sub="Contas salvas" onClick={() => go("passwords")} />
        <QuickTile icon={<FolderOpen size={18} />} title="Documentos" sub="Arquivos guardados" onClick={() => go("documents")} />
        <QuickTile icon={<FileText size={18} />} title="Notas" sub="Suas anotações" onClick={() => go("notes")} />
      </div>

      <div style={{ flex: 1 }} />
      <BottomNav go={go} active="home" />
    </div>
  );
}

function QuickTile({ icon, title, sub, onClick, wide }) {
  return (
    <div onClick={onClick} style={{
      background: T.card, border: T.cardBorder, borderRadius: 14, padding: 14,
      cursor: "pointer", gridColumn: wide ? "1 / -1" : "auto",
    }}>
      <div style={{
        width: 34, height: 34, borderRadius: 10, background: "rgba(139,63,245,0.15)",
        display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 8, color: T.purple,
      }}>{icon}</div>
      <p style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>{title}</p>
      <p style={{ margin: 0, color: T.sub, fontSize: 12 }}>{sub}</p>
    </div>
  );
}

function BottomNav({ go, active }) {
  const items = [
    { key: "home", icon: <Home size={20} /> },
    { key: "search", icon: <Search size={20} /> },
    { key: "documents", icon: <FolderOpen size={20} /> },
  ];
  return (
    <div style={{
      display: "flex", justifyContent: "space-around", alignItems: "center", background: T.card,
      border: T.cardBorder, borderRadius: 16, padding: "12px 10px", marginTop: 16,
    }}>
      {items.map((it) => (
        <div key={it.key} onClick={() => go(it.key)}
          style={{ color: active === it.key ? T.purple : T.sub, cursor: "pointer" }}>
          {it.icon}
        </div>
      ))}
      <div onClick={() => go("menu")} style={{
        width: 26, height: 26, borderRadius: "50%",
        background: active === "menu" ? T.purpleGrad : "rgba(139,63,245,0.18)",
        display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
      }}>
        <User size={14} color={active === "menu" ? "#fff" : T.purple} />
      </div>
    </div>
  );
}

function PasswordsScreen({ go, items, loading, deleteItem, masterKey }) {
  const [q, setQ] = useState("");
  const filtered = items.filter((i) => i.account_name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div style={screenBase}>
      <TopBar title="Senhas" onBack={() => go("home")} />
      <div style={inputWrap}>
        <Search size={16} color={T.sub} />
        <input style={input} placeholder="Buscar senha" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div style={{ flex: 1, overflowY: "auto" }}>
        {loading && <p style={{ color: T.sub }}>Carregando...</p>}
        {!loading && filtered.length === 0 && (
          <p style={{ color: T.sub, fontSize: 13, marginTop: 30, textAlign: "center" }}>
            Nenhuma senha guardada ainda.
          </p>
        )}
        {filtered.map((i) => (
          <PasswordRow key={i.id} item={i} onDelete={() => deleteItem(i.id)} masterKey={masterKey} />
        ))}
      </div>
      <PrimaryButton onClick={() => go("addPassword")}>+ Adicionar senha</PrimaryButton>
      <BottomNav go={go} active="none" />
    </div>
  );
}

function PasswordRow({ item, onDelete, masterKey }) {
  const [show, setShow] = useState(false);
  let plain = "";
  try { plain = xorDecrypt(item.password_encrypted, masterKey); } catch { plain = "••••••••"; }
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      background: T.card, border: T.cardBorder, borderRadius: 14, padding: 12, marginBottom: 10,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10, background: "rgba(139,63,245,0.15)",
          display: "flex", alignItems: "center", justifyContent: "center", color: T.purple,
        }}><Instagram size={16} /></div>
        <div>
          <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{item.account_name}</p>
          <p style={{ margin: 0, fontSize: 12, color: T.sub }}>{show ? plain : "••••••••"}</p>
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, color: T.sub }}>
        <span onClick={() => setShow(!show)} style={{ cursor: "pointer" }}>
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </span>
        <span onClick={onDelete} style={{ cursor: "pointer" }}><Trash2 size={16} /></span>
      </div>
    </div>
  );
}

function AddPasswordScreen({ go, addItem, masterKey, loading }) {
  const [conta, setConta] = useState("");
  const [user, setUsr] = useState("");
  const [senha, setSenha] = useState("");
  const [categoria, setCategoria] = useState("");
  return (
    <div style={screenBase}>
      <TopBar title="Adicionar senha" onBack={() => go("passwords")} />
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <div style={{
          width: 60, height: 60, borderRadius: 16, background: T.purpleGrad, margin: "0 auto",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}><Lock size={26} color="#fff" /></div>
      </div>
      <Field icon={<Globe size={16} color={T.sub} />} placeholder="Nome da conta" value={conta} onChange={setConta} />
      <Field icon={<User size={16} color={T.sub} />} placeholder="Usuário / E-mail" value={user} onChange={setUsr} />
      <Field icon={<Lock size={16} color={T.sub} />} placeholder="Senha" value={senha} onChange={setSenha} toggle />
      <Field icon={<FolderOpen size={16} color={T.sub} />} placeholder="Categoria" value={categoria} onChange={setCategoria} />
      <div style={{ flex: 1 }} />
      <PrimaryButton
        loading={loading}
        onClick={() => {
          if (!conta || !senha) return;
          addItem({
            account_name: conta,
            username: user,
            password_encrypted: xorEncrypt(senha, masterKey),
            category: categoria,
          });
        }}
      >
        Salvar senha
      </PrimaryButton>
    </div>
  );
}

const FOLDER_ICONS = { Pessoais: "#a855f7", Trabalhos: "#3b82f6", Escola: "#22c55e", Outros: "#eab308" };
const DEFAULT_CATEGORIES = ["Pessoais", "Trabalhos", "Escola", "Outros"];

function DocumentsScreen({ go, docItems, loading, openFolder }) {
  const counts = {};
  docItems.forEach((d) => { counts[d.category || "Outros"] = (counts[d.category || "Outros"] || 0) + 1; });
  const categories = Array.from(new Set([...DEFAULT_CATEGORIES, ...Object.keys(counts)]));
  return (
    <div style={screenBase}>
      <TopBar title="Documentos" onBack={() => go("home")} />
      <div style={inputWrap}>
        <Search size={16} color={T.sub} />
        <input style={input} placeholder="Buscar documento" disabled />
      </div>
      <div style={{ flex: 1, overflowY: "auto" }}>
        {loading && <p style={{ color: T.sub }}>Carregando...</p>}
        {categories.map((cat) => (
          <div
            key={cat}
            onClick={() => openFolder(cat)}
            style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              background: T.card, border: T.cardBorder, borderRadius: 14, padding: 14, marginBottom: 10, cursor: "pointer",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{
                width: 38, height: 38, borderRadius: 10, background: `${FOLDER_ICONS[cat] || T.purple}22`,
                display: "flex", alignItems: "center", justifyContent: "center", color: FOLDER_ICONS[cat] || T.purple,
              }}><Folder size={18} /></div>
              <div>
                <p style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>{cat}</p>
                <p style={{ margin: 0, fontSize: 12, color: T.sub }}>{counts[cat] || 0} arquivos</p>
              </div>
            </div>
            <ChevronRight size={16} color={T.sub} />
          </div>
        ))}
      </div>
      <div style={{
        position: "absolute", right: 30, bottom: 90, width: 48, height: 48, borderRadius: "50%",
        background: T.purpleGrad, display: "flex", alignItems: "center", justifyContent: "center",
        cursor: "pointer", boxShadow: "0 6px 20px rgba(139,63,245,0.4)",
      }} onClick={() => go("addDocument")}>
        <Plus color="#fff" size={22} />
      </div>
      <BottomNav go={go} active="documents" />
    </div>
  );
}

function FolderScreen({ go, category, docItems, openDocument, deleteDocument }) {
  const filtered = docItems.filter((d) => (d.category || "Outros") === category);
  return (
    <div style={screenBase}>
      <TopBar title={category} onBack={() => go("documents")} />
      <div style={{ flex: 1, overflowY: "auto" }}>
        {filtered.length === 0 && (
          <p style={{ color: T.sub, fontSize: 13, textAlign: "center", marginTop: 30 }}>Pasta vazia.</p>
        )}
        {filtered.map((d) => (
          <div key={d.id} style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            background: T.card, border: T.cardBorder, borderRadius: 14, padding: 12, marginBottom: 10,
          }}>
            <div onClick={() => openDocument(d)} style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", flex: 1 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10, background: "rgba(139,63,245,0.15)",
                display: "flex", alignItems: "center", justifyContent: "center", color: T.purple,
              }}><FileIconLucide size={16} /></div>
              <p style={{ margin: 0, fontSize: 14 }}>{d.name}</p>
            </div>
            <Trash2 size={16} color={T.sub} style={{ cursor: "pointer" }} onClick={() => deleteDocument(d.id)} />
          </div>
        ))}
      </div>
      <PrimaryButton onClick={() => go("addDocument")}>+ Adicionar documento</PrimaryButton>
    </div>
  );
}

function AddDocumentScreen({ go, addDocument, loading, defaultCategory }) {
  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState(defaultCategory || "");
  const [file, setFile] = useState(null);
  return (
    <div style={screenBase}>
      <TopBar title="Adicionar documento" onBack={() => go("documents")} />
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <div style={{
          width: 64, height: 64, borderRadius: 18, background: "rgba(139,63,245,0.15)",
          border: "1px solid rgba(139,63,245,0.3)", margin: "0 auto",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}><FileText size={26} color={T.purple} /></div>
      </div>
      <Field icon={<FileText size={16} color={T.sub} />} placeholder="Nome do documento" value={nome} onChange={setNome} />
      <span style={label}>Categoria</span>
      <select
        value={categoria}
        onChange={(e) => setCategoria(e.target.value)}
        style={{ ...inputWrap, color: T.text, appearance: "none" }}
      >
        <option value="">Selecione</option>
        {DEFAULT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <label style={{
        display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
        background: "#1c1526", border: `1px dashed rgba(139,63,245,0.4)`, borderRadius: 12,
        padding: "16px", marginBottom: 16, cursor: "pointer", color: T.sub, fontSize: 13,
      }}>
        <Upload size={16} />
        {file ? file.name : "Selecionar arquivo"}
        <input type="file" style={{ display: "none" }} onChange={(e) => setFile(e.target.files[0])} />
      </label>
      <div style={{ flex: 1 }} />
      <PrimaryButton
        loading={loading}
        onClick={() => nome && file && addDocument({ name: nome, category: categoria || "Outros", file })}
      >
        Salvar documento
      </PrimaryButton>
    </div>
  );
}

function GalleryScreen({ go, mediaItems, mediaThumbs, loading, addMedia, viewMedia }) {
  const [tab, setTab] = useState("fotos"); // "fotos" | "videos"
  const filtered = mediaItems.filter((m) =>
    tab === "fotos" ? m.media_type !== "video" : m.media_type === "video"
  );
  return (
    <div style={screenBase}>
      <TopBar title="Galeria" onBack={() => go("home")} />

      {/* abas Fotos / Vídeos */}
      <div style={{
        display: "flex", gap: 8, background: "#1c1526", borderRadius: 12,
        padding: 4, marginBottom: 16,
      }}>
        {[["fotos", "Fotos"], ["videos", "Vídeos"]].map(([key, label]) => (
          <div
            key={key}
            onClick={() => setTab(key)}
            style={{
              flex: 1, textAlign: "center", padding: "8px 0", borderRadius: 9,
              fontSize: 13, fontWeight: 600, cursor: "pointer",
              background: tab === key ? T.purpleGrad : "transparent",
              color: tab === key ? "#fff" : T.sub,
            }}
          >
            {label}
          </div>
        ))}
      </div>

      {loading && <p style={{ color: T.sub }}>Carregando...</p>}
      {!loading && filtered.length === 0 && (
        <p style={{ color: T.sub, fontSize: 13, textAlign: "center", marginTop: 30 }}>
          {tab === "fotos" ? "Nenhuma foto guardada ainda." : "Nenhum vídeo guardado ainda."}
        </p>
      )}
      <div style={{
        display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8,
        overflowY: "auto", flex: 1,
      }}>
        {filtered.map((m) => (
          <div
            key={m.id}
            onClick={() => viewMedia(m)}
            style={{
              aspectRatio: "1", borderRadius: 10, background: "rgba(139,63,245,0.12)",
              border: T.cardBorder, display: "flex", alignItems: "center",
              justifyContent: "center", position: "relative", cursor: "pointer",
              overflow: "hidden",
            }}
          >
            {m.media_type === "video"
              ? <Video size={22} color={T.purple} />
              : mediaThumbs[m.id]
                ? <img src={mediaThumbs[m.id]} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                : <ImageIcon size={22} color={T.purple} />}
          </div>
        ))}
      </div>
      <label style={{
        ...btnStyle, display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
        marginTop: 14, cursor: "pointer",
      }}>
        <Plus size={18} /> Adicionar foto ou vídeo
        <input type="file" accept="image/*,video/*" style={{ display: "none" }}
          onChange={(e) => e.target.files[0] && addMedia(e.target.files[0])} />
      </label>
      <BottomNav go={go} active="none" />
    </div>
  );
}

function ZoomableMedia({ src, alt }) {
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const gestureRef = useRef({});
  const lastTapRef = useRef(0);
  const [dragging, setDragging] = useState(false);

  function clampScale(s) { return Math.min(4, Math.max(1, s)); }
  function dist(touches) {
    const [a, b] = touches;
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }

  function resetZoom() { setScale(1); setTranslate({ x: 0, y: 0 }); }

  function handleTouchStart(e) {
    if (e.touches.length === 2) {
      gestureRef.current.pinchStartDist = dist(e.touches);
      gestureRef.current.pinchStartScale = scale;
      setDragging(true);
    } else if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        scale > 1 ? resetZoom() : setScale(2.5);
        lastTapRef.current = 0;
      } else {
        lastTapRef.current = now;
      }
      gestureRef.current.panStart = { x: e.touches[0].clientX - translate.x, y: e.touches[0].clientY - translate.y };
      setDragging(true);
    }
  }

  function handleTouchMove(e) {
    if (e.touches.length === 2 && gestureRef.current.pinchStartDist) {
      const next = clampScale(gestureRef.current.pinchStartScale * (dist(e.touches) / gestureRef.current.pinchStartDist));
      setScale(next);
    } else if (e.touches.length === 1 && scale > 1 && gestureRef.current.panStart) {
      setTranslate({
        x: e.touches[0].clientX - gestureRef.current.panStart.x,
        y: e.touches[0].clientY - gestureRef.current.panStart.y,
      });
    }
  }

  function handleTouchEnd(e) {
    setDragging(false);
    if (e.touches.length === 0) {
      gestureRef.current = {};
      if (scale <= 1) resetZoom();
    }
  }

  function handleDoubleClick() {
    scale > 1 ? resetZoom() : setScale(2.5);
  }

  return (
    <div
      style={{ width: "100%", height: "100%", overflow: "hidden", touchAction: "none", display: "flex", alignItems: "center", justifyContent: "center" }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onDoubleClick={handleDoubleClick}
    >
      <img
        src={src}
        alt={alt || ""}
        draggable={false}
        style={{
          width: "100%", maxHeight: 460, objectFit: "contain",
          transform: `translate(${translate.x}px, ${translate.y}px) scale(${scale})`,
          transition: dragging ? "none" : "transform 0.2s ease-out",
          cursor: scale > 1 ? "grab" : "zoom-in",
        }}
      />
    </div>
  );
}

function MediaViewerScreen({ media, mediaUrl, urlLoading, go, deleteMedia, toggleFavorite }) {
  const [menuOpen, setMenuOpen] = useState(false);
  if (!media) {
    return (
      <div style={screenBase}>
        <TopBar title="" onBack={() => go("gallery")} />
        <p style={{ color: T.sub, textAlign: "center", marginTop: 40 }}>Item não encontrado.</p>
      </div>
    );
  }

  async function handleShare() {
    setMenuOpen(false);
    if (!mediaUrl) return;
    if (navigator.share) {
      try { await navigator.share({ url: mediaUrl }); } catch (_) {}
    } else {
      try { await navigator.clipboard.writeText(mediaUrl); } catch (_) {}
    }
  }

  function handleDownload() {
    setMenuOpen(false);
    if (!mediaUrl) return;
    const a = document.createElement("a");
    a.href = mediaUrl;
    a.download = "";
    a.target = "_blank";
    a.click();
  }

  function handleDelete() {
    setMenuOpen(false);
    deleteMedia(media.id);
    go("gallery");
  }

  const menuItems = [
    { icon: <Star size={16} />, label: media.is_favorite ? "Remover dos favoritos" : "Favoritar", onClick: () => { setMenuOpen(false); toggleFavorite(media); } },
    { icon: <FolderInput size={16} />, label: "Mover", onClick: () => setMenuOpen(false) },
    { icon: <Share2 size={16} />, label: "Compartilhar", onClick: handleShare },
    { icon: <Download size={16} />, label: "Salvar no dispositivo", onClick: handleDownload },
    { icon: <Trash2 size={16} color={T.danger} />, label: "Excluir", onClick: handleDelete, danger: true },
  ];

  return (
    <div style={{ ...screenBase, position: "relative" }}>
      <TopBar
        title=""
        onBack={() => go("gallery")}
        right={
          <div style={{ position: "relative" }}>
            <MoreVertical size={20} style={{ cursor: "pointer" }} onClick={() => setMenuOpen((o) => !o)} />
            {menuOpen && (
              <>
                <div style={{ position: "fixed", inset: 0, zIndex: 5 }} onClick={() => setMenuOpen(false)} />
                <div style={{
                  position: "absolute", top: 28, right: 0, zIndex: 6, minWidth: 190,
                  background: "#1c1526", border: T.cardBorder, borderRadius: 12,
                  boxShadow: "0 10px 30px rgba(0,0,0,0.5)", overflow: "hidden",
                }}>
                  {menuItems.map((it, i) => (
                    <div
                      key={i}
                      onClick={it.onClick}
                      style={{
                        display: "flex", alignItems: "center", gap: 10, padding: "12px 14px",
                        fontSize: 13, cursor: "pointer", color: it.danger ? T.danger : T.text,
                        borderTop: i > 0 ? "1px solid rgba(255,255,255,0.06)" : "none",
                      }}
                    >
                      {it.icon}{it.label}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        }
      />

      <div style={{
        flex: 1, borderRadius: 14, overflow: "hidden", background: "rgba(139,63,245,0.08)",
        border: T.cardBorder, display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        {urlLoading && <p style={{ color: T.sub, fontSize: 13 }}>Carregando...</p>}
        {!urlLoading && mediaUrl && media.media_type === "video" && (
          <video src={mediaUrl} controls style={{ width: "100%", maxHeight: 460 }} />
        )}
        {!urlLoading && mediaUrl && media.media_type !== "video" && (
          <ZoomableMedia key={media.id} src={mediaUrl} alt="" />
        )}
        {!urlLoading && !mediaUrl && (
          media.media_type === "video" ? <Video size={40} color={T.purple} /> : <ImageIcon size={40} color={T.purple} />
        )}
      </div>
    </div>
  );
}

function NotesScreen({ go, noteItems, loading, openNote }) {
  const accents = ["#8B3FF5", "#3FA9F5", "#F5A93F", "#4CD07D", "#F5573F"];
  return (
    <div style={{ ...screenBase, position: "relative" }}>
      <TopBar title="Notas" onBack={() => go("home")} />
      <div style={inputWrap}>
        <Search size={16} color={T.sub} />
        <input style={input} placeholder="Buscar nota" disabled />
      </div>
      <div style={{ flex: 1, overflowY: "auto" }}>
        {loading && <p style={{ color: T.sub }}>Carregando...</p>}
        {!loading && noteItems.length === 0 && (
          <div style={{ textAlign: "center", marginTop: 40 }}>
            <div style={{
              width: 56, height: 56, borderRadius: 16, background: "rgba(139,63,245,0.15)",
              display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px",
            }}><StickyNote size={24} color={T.purple} /></div>
            <p style={{ color: T.sub, fontSize: 13 }}>Nenhuma nota ainda.<br />Toque em + para criar a primeira.</p>
          </div>
        )}
        {noteItems.map((n, i) => {
          const accent = accents[i % accents.length];
          const preview = (n.content || "").replace(/\s+/g, " ").trim();
          const date = n.updated_at || n.created_at;
          return (
            <div
              key={n.id}
              onClick={() => openNote(n)}
              style={{
                display: "flex", alignItems: "flex-start", gap: 12,
                background: T.card, border: T.cardBorder, borderRadius: 14,
                padding: 14, marginBottom: 10, cursor: "pointer",
              }}
            >
              <div style={{
                width: 38, height: 38, minWidth: 38, borderRadius: 10, background: `${accent}22`,
                display: "flex", alignItems: "center", justifyContent: "center", color: accent,
              }}><StickyNote size={18} /></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>{n.title || "Sem título"}</p>
                <p style={{
                  margin: "3px 0 0", fontSize: 12, color: T.sub,
                  whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                }}>{preview || "Nota vazia"}</p>
              </div>
              {date && (
                <span style={{ fontSize: 11, color: T.sub, whiteSpace: "nowrap" }}>
                  {new Date(date).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div style={{
        position: "absolute", right: 30, bottom: 30, width: 48, height: 48, borderRadius: "50%",
        background: T.purpleGrad, display: "flex", alignItems: "center", justifyContent: "center",
        cursor: "pointer", boxShadow: "0 6px 20px rgba(139,63,245,0.4)",
      }} onClick={() => openNote(null)}>
        <Plus color="#fff" size={22} />
      </div>
    </div>
  );
}

function NoteEditorScreen({ go, note, saveNote, deleteNote, loading }) {
  const [title, setTitle] = useState(note?.title || "");
  const [content, setContent] = useState(note?.content || "");
  const date = note?.updated_at || note?.created_at;
  return (
    <div style={screenBase}>
      <TopBar
        title={note ? "Editar nota" : "Nova nota"}
        onBack={() => go("notes")}
        right={note && (
          <Trash2 size={18} color={T.danger} style={{ cursor: "pointer" }}
            onClick={() => { deleteNote(note.id); go("notes"); }} />
        )}
      />
      <div style={{
        background: T.card, border: T.cardBorder, borderRadius: T.radius,
        padding: 18, flex: 1, display: "flex", flexDirection: "column",
      }}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título"
          style={{
            background: "transparent", border: "none", outline: "none", color: T.text,
            fontSize: 19, fontWeight: 700, marginBottom: 4, padding: "4px 0",
          }}
        />
        {date && (
          <p style={{ margin: "0 0 12px", fontSize: 11, color: T.sub }}>
            Editado em {new Date(date).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" })}
          </p>
        )}
        <div style={{ height: 1, background: "rgba(139,63,245,0.15)", marginBottom: 14 }} />
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Escreva sua anotação..."
          style={{
            background: "transparent", border: "none", outline: "none", color: T.text,
            fontSize: 14, lineHeight: 1.6, flex: 1, resize: "none", fontFamily: "inherit",
          }}
        />
      </div>
      <PrimaryButton
        loading={loading}
        disabled={!title.trim() && !content.trim()}
        onClick={() => saveNote({ id: note?.id, title: title.trim() || "Sem título", content })}
      >
        Salvar nota
      </PrimaryButton>
    </div>
  );
}

function ProfileSheet({ user, onClose, go, doLogout }) {
  const items = [
    { icon: <FolderOpen size={18} />, label: "Documentos", key: "documents" },
    { icon: <Lock size={18} />, label: "Senhas", key: "passwords" },
    { icon: <StickyNote size={18} />, label: "Notas", key: "notes" },
    { icon: <Settings size={18} />, label: "Configurações", key: "settings" },
  ];
  return (
    <>
      <div onClick={onClose} style={{
        position: "absolute", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 20,
      }} />
      <div style={{
        position: "absolute", top: 0, right: 0, bottom: 0, width: "55%", zIndex: 21,
        background: T.card, borderLeft: T.cardBorder, borderTopLeftRadius: 22, borderBottomLeftRadius: 22,
        padding: "26px 18px 20px", display: "flex", flexDirection: "column",
        boxShadow: "-10px 0 40px rgba(0,0,0,0.5)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 22 }}>
          <div style={{
            width: 50, height: 50, borderRadius: "50%", background: T.purpleGrad,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}><User size={22} color="#fff" /></div>
          <div>
            <p style={{ margin: 0, fontWeight: 700, color: T.purple }}>{(user?.email || "").split("@")[0]}</p>
            <p style={{ margin: 0, color: T.sub, fontSize: 12 }}>{user?.email}</p>
          </div>
        </div>
        {items.map((it) => (
          <div key={it.key} onClick={() => { onClose(); go(it.key); }} style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "13px 4px", borderBottom: "1px solid rgba(255,255,255,0.06)", cursor: "pointer",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, color: T.text }}>
              {it.icon}<span style={{ fontSize: 14 }}>{it.label}</span>
            </div>
            <ChevronRight size={16} color={T.sub} />
          </div>
        ))}
        <div onClick={() => { onClose(); doLogout(); }} style={{
          display: "flex", alignItems: "center", gap: 12, padding: "13px 4px",
          color: T.danger, cursor: "pointer", marginTop: 8,
        }}>
          <LogOut size={18} /><span style={{ fontSize: 14 }}>Sair do app</span>
        </div>
      </div>
    </>
  );
}

function SideMenu({ go, user, doLogout } ) {
  const items = [
    { icon: <Home size={18} />, label: "Home", key: "home" },
    { icon: <FolderOpen size={18} />, label: "Documentos", key: "documents" },
    { icon: <Lock size={18} />, label: "Senhas", key: "passwords" },
    { icon: <Settings size={18} />, label: "Configurações", key: "settings" },
  ];
  return (
    <div style={screenBase}>
      <TopBar title="" onBack={() => go("home")} />
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <div style={{
          width: 46, height: 46, borderRadius: "50%", background: T.purpleGrad,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}><User size={20} color="#fff" /></div>
        <div>
          <p style={{ margin: 0, fontWeight: 600 }}>{(user?.email || "").split("@")[0]}</p>
          <p style={{ margin: 0, color: T.sub, fontSize: 12 }}>{user?.email}</p>
        </div>
      </div>
      {items.map((it) => (
        <div key={it.key} onClick={() => go(it.key)} style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "14px 4px", borderBottom: "1px solid rgba(255,255,255,0.06)", cursor: "pointer",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, color: T.text }}>
            {it.icon}<span style={{ fontSize: 14 }}>{it.label}</span>
          </div>
          <ChevronRight size={16} color={T.sub} />
        </div>
      ))}
      <div onClick={doLogout} style={{
        display: "flex", alignItems: "center", gap: 12, padding: "14px 4px",
        color: T.danger, cursor: "pointer", marginTop: 10,
      }}>
        <LogOut size={18} /><span style={{ fontSize: 14 }}>Sair do app</span>
      </div>
    </div>
  );
}

function SettingsScreen({ go }) {
  const rows = [
    { icon: <Lock size={16} />, title: "Bloqueio do app", sub: "1 minuto" },
    { icon: <Fingerprint size={16} />, title: "Biometria", sub: "Ativado" },
    { icon: <Trash2 size={16} />, title: "Destruir dados", sub: "Após 5 tentativas" },
  ];
  const geral = [
    { icon: <Palette size={16} />, title: "Tema", sub: "Escuro" },
    { icon: <Bell size={16} />, title: "Notificações", sub: "Ativado" },
    { icon: <Globe size={16} />, title: "Idioma", sub: "Português" },
  ];
  return (
    <div style={screenBase}>
      <TopBar title="Configurações" onBack={() => go("menu")} />
      <p style={{ color: T.sub, fontSize: 12, marginBottom: 8 }}>SEGURANÇA</p>
      {rows.map((r) => <SettingsRow key={r.title} {...r} />)}
      <p style={{ color: T.sub, fontSize: 12, margin: "20px 0 8px" }}>GERAL</p>
      {geral.map((r) => <SettingsRow key={r.title} {...r} />)}
    </div>
  );
}
function SettingsRow({ icon, title, sub }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      background: T.card, border: T.cardBorder, borderRadius: 12, padding: 12, marginBottom: 8,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ color: T.purple }}>{icon}</div>
        <div>
          <p style={{ margin: 0, fontSize: 14 }}>{title}</p>
          <p style={{ margin: 0, fontSize: 11, color: T.sub }}>{sub}</p>
        </div>
      </div>
      <ChevronRight size={16} color={T.sub} />
    </div>
  );
}

function LockScreen({ unlock, masterKey, setMasterKey, err }) {
  return (
    <div style={{ ...screenBase, justifyContent: "center", alignItems: "center", textAlign: "center" }}>
      <div style={{
        width: 90, height: 90, borderRadius: "50%", background: "rgba(139,63,245,0.15)",
        display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20,
        border: "1px solid rgba(139,63,245,0.3)",
      }}>
        <Fingerprint size={40} color={T.purple} />
      </div>
      <h3 style={{ margin: "0 0 4px" }}>Desbloquear</h3>
      <p style={{ color: T.sub, fontSize: 13, marginBottom: 20 }}>Digite sua senha mestre para continuar</p>
      <div style={{ width: "100%" }}>
        <Field icon={<Lock size={16} color={T.sub} />} placeholder="Senha mestre" value={masterKey} onChange={setMasterKey} toggle />
      </div>
      {err && <p style={{ color: T.danger, fontSize: 12 }}>{err}</p>}
      <div style={{ width: "100%", marginTop: 10 }}>
        <PrimaryButton onClick={unlock}>Desbloquear</PrimaryButton>
      </div>
    </div>
  );
}

/* ============ APP RAIZ ============ */
export default function CofreProMax() {
  const [screen, setScreen] = useState("login");
  const [showProfileSheet, setShowProfileSheet] = useState(false);
  const [session, setSession] = useState(null); // { access_token, user }
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState([]);
  const [masterKey, setMasterKey] = useState(""); // usada só p/ (des)ofuscar senhas localmente
  const [locked, setLocked] = useState(false);

  // fluxo de recuperação de senha
  const [recoverEmail, setRecoverEmail] = useState("");
  const [recoverToken, setRecoverToken] = useState(null); // access_token temporário pós-verificação
  const [cooldown, setCooldown] = useState(0);

  // documentos
  const [docItems, setDocItems] = useState([]);
  const [docLoading, setDocLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");

  // galeria
  const [mediaItems, setMediaItems] = useState([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaThumbs, setMediaThumbs] = useState({});
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaUrlLoading, setMediaUrlLoading] = useState(false);

  // notas
  const [noteItems, setNoteItems] = useState([]);
  const [noteLoading, setNoteLoading] = useState(false);
  const [selectedNote, setSelectedNote] = useState(null);

  async function loadDocuments(token) {
    setDocLoading(true);
    try {
      const data = await sbRest("vault_documents?select=*&order=created_at.desc", { token });
      setDocItems(data);
    } catch (e) { /* tabela pode não existir ainda */ }
    setDocLoading(false);
  }

  async function addDocument({ name, category, file }) {
    setDocLoading(true); setErr("");
    try {
      const path = `${session.user.id}/${Date.now()}_${file.name}`;
      await sbStorageUpload(session.access_token, "documents", path, file);
      const data = await sbRest("vault_documents", {
        method: "POST", token: session.access_token,
        body: { name, category, storage_path: path, user_id: session.user.id },
      });
      setDocItems([data[0], ...docItems]);
      setScreen("folder");
    } catch (e) { setErr(e.message); }
    setDocLoading(false);
  }

  async function deleteDocument(id) {
    try {
      await sbRest(`vault_documents?id=eq.${id}`, { method: "DELETE", token: session.access_token });
      setDocItems(docItems.filter((d) => d.id !== id));
    } catch (e) { setErr(e.message); }
  }

  async function openDocument(doc) {
    try {
      const url = await sbStorageSignedUrl(session.access_token, "documents", doc.storage_path);
      window.open(url, "_blank");
    } catch (e) { setErr(e.message); }
  }

  function openFolder(cat) { setSelectedCategory(cat); setScreen("folder"); }

  async function loadMedia(token) {
    setMediaLoading(true);
    try {
      const data = await sbRest("vault_media?select=*&order=created_at.desc", { token });
      setMediaItems(data);
      loadThumbs(token, data);
    } catch (e) { /* tabela pode não existir ainda */ }
    setMediaLoading(false);
  }

  function loadThumbs(token, list) {
    list.filter((m) => m.media_type !== "video").forEach(async (m) => {
      try {
        const url = await sbStorageSignedUrl(token, "gallery", m.storage_path);
        setMediaThumbs((prev) => ({ ...prev, [m.id]: url }));
      } catch (e) { /* ignora falha pontual de miniatura */ }
    });
  }

  async function addMedia(file) {
    setMediaLoading(true); setErr("");
    try {
      const path = `${session.user.id}/${Date.now()}_${file.name}`;
      await sbStorageUpload(session.access_token, "gallery", path, file);
      const media_type = file.type.startsWith("video") ? "video" : "photo";
      const data = await sbRest("vault_media", {
        method: "POST", token: session.access_token,
        body: { storage_path: path, media_type, user_id: session.user.id },
      });
      setMediaItems([data[0], ...mediaItems]);
      loadThumbs(session.access_token, data);
    } catch (e) { setErr(e.message); }
    setMediaLoading(false);
  }

  async function deleteMedia(id) {
    try {
      await sbRest(`vault_media?id=eq.${id}`, { method: "DELETE", token: session.access_token });
      setMediaItems(mediaItems.filter((m) => m.id !== id));
    } catch (e) { setErr(e.message); }
  }

  async function viewMedia(item) {
    setSelectedMedia(item);
    setMediaUrl("");
    setMediaUrlLoading(true);
    setScreen("mediaView");
    try {
      const url = await sbStorageSignedUrl(session.access_token, "gallery", item.storage_path);
      setMediaUrl(url);
    } catch (e) { /* preview indisponível */ }
    setMediaUrlLoading(false);
  }

  async function toggleFavorite(item) {
    const updated = { ...item, is_favorite: !item.is_favorite };
    setMediaItems(mediaItems.map((m) => (m.id === item.id ? updated : m)));
    setSelectedMedia(updated);
    try {
      await sbRest(`vault_media?id=eq.${item.id}`, {
        method: "PATCH", token: session.access_token, body: { is_favorite: updated.is_favorite },
      });
    } catch (e) { /* coluna is_favorite pode não existir ainda na tabela */ }
  }

  async function loadNotes(token) {
    setNoteLoading(true);
    try {
      const data = await sbRest("vault_notes?select=*&order=updated_at.desc", { token });
      setNoteItems(data);
    } catch (e) { /* tabela pode não existir ainda */ }
    setNoteLoading(false);
  }

  function openNote(note) {
    setSelectedNote(note);
    go("noteEditor");
  }

  async function saveNote({ id, title, content }) {
    setNoteLoading(true); setErr("");
    try {
      if (id) {
        const data = await sbRest(`vault_notes?id=eq.${id}`, {
          method: "PATCH", token: session.access_token,
          body: { title, content, updated_at: new Date().toISOString() },
        });
        setNoteItems(noteItems.map((n) => (n.id === id ? data[0] : n)));
      } else {
        const data = await sbRest("vault_notes", {
          method: "POST", token: session.access_token,
          body: { title, content, user_id: session.user.id },
        });
        setNoteItems([data[0], ...noteItems]);
      }
      setScreen("notes");
    } catch (e) { setErr(e.message); }
    setNoteLoading(false);
  }

  async function deleteNote(id) {
    try {
      await sbRest(`vault_notes?id=eq.${id}`, { method: "DELETE", token: session.access_token });
      setNoteItems(noteItems.filter((n) => n.id !== id));
    } catch (e) { setErr(e.message); }
  }

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendCode(email) {
    setErr(""); setLoading(true);
    try {
      await sbAuth("recover", { email });
      setRecoverEmail(email);
      setCooldown(45);
      setScreen("verifyCode");
    } catch (e) { setErr(e.message); }
    setLoading(false);
  }

  async function verifyCode(code) {
    setErr(""); setLoading(true);
    try {
      const data = await sbAuth("verify", { email: recoverEmail, token: code, type: "recovery" });
      setRecoverToken(data.access_token);
      setScreen("newPassword");
    } catch (e) { setErr("Código inválido ou expirado."); }
    setLoading(false);
  }

  async function saveNewPassword(novaSenha) {
    setErr(""); setLoading(true);
    try {
      await sbUpdatePassword(recoverToken, novaSenha);
      setRecoverToken(null);
      setScreen("login");
    } catch (e) { setErr(e.message); }
    setLoading(false);
  }

  async function doLogin(email, senha) {
    setErr(""); setLoading(true);
    try {
      const data = await sbAuth("token?grant_type=password", { email, password: senha });
      setSession(data);
      setMasterKey(senha);
      setScreen("home");
      loadItems(data.access_token);
      loadDocuments(data.access_token);
      loadMedia(data.access_token);
      loadNotes(data.access_token);
    } catch (e) { setErr(e.message); }
    setLoading(false);
  }

  async function doSignup(nome, email, senha) {
    setErr(""); setLoading(true);
    try {
      const data = await sbAuth("signup", { email, password: senha, data: { nome } });
      if (data.access_token) {
        setSession(data);
        setMasterKey(senha);
        setScreen("home");
      } else {
        setErr("Conta criada! Verifique seu e-mail para confirmar.");
        setScreen("login");
      }
    } catch (e) { setErr(e.message); }
    setLoading(false);
  }

  function doLogout() {
    setSession(null); setItems([]); setMasterKey(""); setScreen("login");
  }

  async function loadItems(token) {
    try {
      const data = await sbRest("vault_passwords?select=*&order=created_at.desc", { token });
      setItems(data);
    } catch (e) { /* tabela pode ainda não existir */ }
  }

  async function addItem(payload) {
    setLoading(true);
    try {
      const data = await sbRest("vault_passwords", {
        method: "POST", token: session.access_token,
        body: { ...payload, user_id: session.user.id },
      });
      setItems([data[0], ...items]);
      setScreen("passwords");
    } catch (e) { setErr(e.message); }
    setLoading(false);
  }

  async function deleteItem(id) {
    try {
      await sbRest(`vault_passwords?id=eq.${id}`, { method: "DELETE", token: session.access_token });
      setItems(items.filter((i) => i.id !== id));
    } catch (e) { setErr(e.message); }
  }

  function go(next) { setErr(""); setScreen(next); }

  const frame = {
    width: 380, margin: "20px auto", borderRadius: 34, overflow: "hidden",
    boxShadow: "0 20px 60px rgba(0,0,0,0.5)", border: "8px solid #050308",
    position: "relative",
  };

  let body;
  if (!session) {
    if (screen === "signup") {
      body = <SignupScreen go={go} doSignup={doSignup} err={err} loading={loading} />;
    } else if (screen === "forgotPassword") {
      body = <ForgotPasswordScreen go={go} sendCode={sendCode} err={err} loading={loading} />;
    } else if (screen === "verifyCode") {
      body = <VerifyCodeScreen go={go} email={recoverEmail} verifyCode={verifyCode} resendCode={() => sendCode(recoverEmail)} err={err} loading={loading} cooldown={cooldown} />;
    } else if (screen === "newPassword") {
      body = <NewPasswordScreen go={go} resetToken={recoverToken} saveNewPassword={saveNewPassword} err={err} loading={loading} />;
    } else {
      body = <LoginScreen go={go} doLogin={doLogin} err={err} loading={loading} />;
    }
  } else if (locked) {
    body = <LockScreen
      masterKey={masterKey} setMasterKey={setMasterKey} err={err}
      unlock={() => setLocked(false)}
    />;
  } else {
    switch (screen) {
      case "passwords":
        body = <PasswordsScreen go={go} items={items} loading={loading} deleteItem={deleteItem} masterKey={masterKey} />;
        break;
      case "addPassword":
        body = <AddPasswordScreen go={go} addItem={addItem} masterKey={masterKey} loading={loading} />;
        break;
      case "menu":
        body = <SideMenu go={go} user={session.user} doLogout={doLogout} />;
        break;
      case "settings":
        body = <SettingsScreen go={go} />;
        break;
      case "documents":
        body = <DocumentsScreen go={go} docItems={docItems} loading={docLoading} openFolder={openFolder} />;
        break;
      case "folder":
        body = <FolderScreen go={go} category={selectedCategory} docItems={docItems} openDocument={openDocument} deleteDocument={deleteDocument} />;
        break;
      case "addDocument":
        body = <AddDocumentScreen go={go} addDocument={addDocument} loading={docLoading} defaultCategory={selectedCategory} />;
        break;
      case "gallery":
        body = <GalleryScreen go={go} mediaItems={mediaItems} mediaThumbs={mediaThumbs} loading={mediaLoading} addMedia={addMedia} viewMedia={viewMedia} />;
        break;
      case "mediaView":
        body = <MediaViewerScreen media={selectedMedia} mediaUrl={mediaUrl} urlLoading={mediaUrlLoading} go={go} deleteMedia={deleteMedia} toggleFavorite={toggleFavorite} />;
        break;
      case "notes":
        body = <NotesScreen go={go} noteItems={noteItems} loading={noteLoading} openNote={openNote} />;
        break;
      case "noteEditor":
        body = <NoteEditorScreen go={go} note={selectedNote} saveNote={saveNote} deleteNote={deleteNote} loading={noteLoading} />;
        break;
      default:
        body = <HomeScreen go={go} user={session.user} itemCount={items.length} openProfile={() => setShowProfileSheet(true)} />;
    }
  }

  return (
    <div style={{ background: "#050308", minHeight: "100vh", padding: 20 }}>
      <div style={frame}>
        {body}
        {showProfileSheet && (
          <ProfileSheet
            user={session?.user}
            go={go}
            doLogout={doLogout}
            onClose={() => setShowProfileSheet(false)}
          />
        )}
      </div>
    </div>
  );
}
