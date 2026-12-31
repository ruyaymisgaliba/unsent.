"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import {
  ArrowDownRight, ArrowLeft, ArrowUpRight, Asterisk, Check, ChevronDown,
  CircleHelp, Command, Grid2X2, LogOut, Mail, Menu, Plus, Search, Settings2,
  Shuffle, SlidersHorizontal, Sparkles, Trash2, X
} from "lucide-react";

type Entry = {
  id: string; user_id: string; title: string; body: string; kind: string;
  person: string | null; color: string; created_at: string; updated_at: string;
};

const colors = [
  { name: "acid", value: "#d8ff35", ink: "#161616" },
  { name: "blue", value: "#315bff", ink: "#ffffff" },
  { name: "pink", value: "#ff77b7", ink: "#21121a" },
  { name: "orange", value: "#ff6238", ink: "#21120c" },
  { name: "lilac", value: "#b7a0ff", ink: "#20172d" },
  { name: "paper", value: "#f2eddf", ink: "#22211d" }
];
const kinds = ["letter", "fragment", "message", "voice note"];
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase: SupabaseClient | null = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

function dateLabel(date: string) {
  return new Date(date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
}
function excerpt(text: string) { return text.replace(/\s+/g, " ").slice(0, 112); }

export default function Home() {
  const [session, setSession] = useState<any>(null);
  const [authReady, setAuthReady] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState<"signin" | "signup" | "forgot" | "reset">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [section, setSection] = useState("all");
  const [query, setQuery] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [kind, setKind] = useState("letter");
  const [person, setPerson] = useState("");
  const [color, setColor] = useState(colors[0].value);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [theme, setTheme] = useState("signal");
  const [randomEntry, setRandomEntry] = useState<Entry | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("unsent-theme");
    if (saved) setTheme(saved);
    if (!supabase) { setLoading(false); return; }
    let active = true;
    const { data: listener } = supabase.auth.onAuthStateChange((event, next) => {
      if (!active) return;
      setSession(next);
      if (event === "PASSWORD_RECOVERY") setAuthMode("reset");
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (!error) setSession(data.session);
      setAuthReady(true);
    }).catch(() => {
      if (active) setAuthReady(true);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase || !session?.user) { setEntries([]); setLoading(false); return; }
    setLoading(true);
    supabase.from("entries").select("*").order("updated_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setToast(error.message);
        setEntries((data || []) as Entry[]);
        setLoading(false);
      });
  }, [session]);

  const filtered = useMemo(() => entries.filter((entry) => {
    const matchesSection = section === "all" || section === "people"
      ? section === "all" || !!entry.person
      : section === "random" ? true : entry.kind === section;
    const haystack = `${entry.title} ${entry.body} ${entry.person || ""}`.toLowerCase();
    return matchesSection && haystack.includes(query.toLowerCase());
  }), [entries, section, query]);

  async function authenticate(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setAuthMessage("");
    if (authMode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });
      setAuthMessage(error ? error.message : "if an account exists for this email, a password reset link is on its way.");
      return;
    }

    if (authMode === "signup") {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setAuthMessage(error.message);
      } else if (data.user && data.user.identities?.length === 0) {
        setAuthMode("signin");
        setAuthMessage("this email already has an account. sign in instead.");
      } else if (!data.session) {
        setAuthMessage("check your email to confirm your account.");
      }
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthMessage(error.message);
  }

  async function signInWithGoogle() {
    if (!supabase) return;
    setAuthMessage("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) setAuthMessage(error.message);
  }

  async function updatePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setAuthMessage("");
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) setAuthMessage(error.message);
    else {
      setNewPassword("");
      setAuthMessage("password updated.");
      setAuthMode("signin");
    }
  }

  function openNew() {
    setEditing(null); setTitle(""); setBody(""); setKind("letter"); setPerson(""); setColor(colors[0].value); setEditorOpen(true);
  }
  function openEdit(entry: Entry) {
    setEditing(entry); setTitle(entry.title); setBody(entry.body); setKind(entry.kind);
    setPerson(entry.person || ""); setColor(entry.color); setEditorOpen(true);
  }
  async function saveEntry() {
    if (!supabase || !session?.user || !body.trim()) return;
    setSaving(true);
    const payload = {
      user_id: session.user.id, title: title.trim() || "untitled", body: body.trim(),
      kind, person: person.trim() || null, color, updated_at: new Date().toISOString()
    };
    const result = editing
      ? await supabase.from("entries").update(payload).eq("id", editing.id).select().single()
      : await supabase.from("entries").insert(payload).select().single();
    setSaving(false);
    if (result.error) { setToast(result.error.message); return; }
    setEntries((current) => editing
      ? current.map((item) => item.id === editing.id ? result.data as Entry : item)
      : [result.data as Entry, ...current]);
    setEditorOpen(false); setToast("saved. safely."); setTimeout(() => setToast(""), 2600);
  }
  async function deleteEntry(entry: Entry) {
    if (!supabase || !confirm("delete this entry forever?")) return;
    const { error } = await supabase.from("entries").delete().eq("id", entry.id);
    if (error) setToast(error.message);
    else { setEntries((current) => current.filter((item) => item.id !== entry.id)); setEditorOpen(false); }
  }
  async function signOut() { await supabase?.auth.signOut(); }
  function chooseRandom() {
    if (!entries.length) return;
    setRandomEntry(entries[Math.floor(Math.random() * entries.length)]);
  }
  function changeTheme(value: string) { setTheme(value); localStorage.setItem("unsent-theme", value); }

  if (!supabase) return <main className="setup-screen">
    <div className="setup-card">
      <div className="brand-mark">u<span>.</span></div>
      <p className="eyebrow">UNSENT® / SETUP REQUIRED</p>
      <h1>one tiny thing<br/>before we begin.</h1>
      <p className="setup-copy">connect your supabase project to turn on private accounts and cross-device sync.</p>
      <div className="setup-steps"><span>01</span> create a supabase project <ArrowUpRight size={15}/></div>
      <div className="setup-steps"><span>02</span> run <code>supabase/schema.sql</code></div>
      <div className="setup-steps"><span>03</span> add the two keys from <code>.env.example</code></div>
      <p className="micro">then run locally or deploy to vercel. your entries stay private by default.</p>
    </div>
  </main>;

  if (!authReady) return <main className="auth-screen"><form className="auth-panel"><p className="muted">checking your session...</p></form></main>;

  if (authMode === "reset") return <main className="auth-screen">
    <div className="auth-noise"/>
    <div className="auth-left">
      <div className="wordmark">unsent<span>.</span></div>
      <div className="auth-big">a fresh<br/><i>start.</i></div>
      <div className="auth-bottom"><span>PRIVATE THOUGHTS. PUBLIC INTERNET. PRIVATE BY DESIGN.</span><span>EST. 2026</span></div>
    </div>
    <form className="auth-panel" onSubmit={updatePassword}>
      <p className="eyebrow">ACCOUNT RECOVERY</p>
      <h2>choose a new password.</h2>
      <p className="muted">make it at least 6 characters long.</p>
      <label>NEW PASSWORD<input type="password" minLength={6} required value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="at least 6 characters"/></label>
      <button className="button-primary auth-submit" type="submit">update password <ArrowUpRight size={17}/></button>
      {authMessage && <p className="auth-message">{authMessage}</p>}
    </form>
  </main>;

  if (!session) return <main className="auth-screen">
    <div className="auth-noise"/>
    <div className="auth-left">
      <div className="wordmark">unsent<span>.</span></div>
      <div className="auth-big">some things<br/><i>stay here.</i></div>
      <div className="auth-bottom"><span>PRIVATE THOUGHTS. PUBLIC INTERNET. PRIVATE BY DESIGN.</span><span>EST. 2026</span></div>
    </div>
    <form className="auth-panel" onSubmit={authenticate}>
      <div className="auth-sticker"><Asterisk size={22}/><span>NOT<br/>SENT</span></div>
      <p className="eyebrow">YOUR OWN LITTLE CORNER OF THE INTERNET</p>
      <h2>{authMode === "signup" ? "make an account." : authMode === "forgot" ? "reset your password." : "welcome back."}</h2>
      <p className="muted">{authMode === "forgot" ? "we'll send a reset link if this email has an account." : "no audience. no pressure. just you and the unsent."}</p>
      <label>EMAIL ADDRESS<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></label>
      {authMode !== "forgot" && <label>PASSWORD<input type="password" minLength={6} required value={password} onChange={e => setPassword(e.target.value)} placeholder="at least 6 characters"/></label>}
      <button className="button-primary auth-submit" type="submit">{authMode === "signup" ? "create account" : authMode === "forgot" ? "send reset link" : "sign in"} <ArrowUpRight size={17}/></button>
      {authMode !== "forgot" && <button className="google-button" type="button" onClick={signInWithGoogle}><span aria-hidden="true">G</span> continue with Google</button>}
      {authMessage && <p className="auth-message">{authMessage}</p>}
      {authMode === "signin" && <p className="switch-auth"><button type="button" onClick={() => { setAuthMode("forgot"); setAuthMessage(""); }}>forgot password?</button></p>}
      {authMode !== "forgot" && <p className="switch-auth">{authMode === "signup" ? "already have an account?" : "new around here?"} <button type="button" onClick={() => { setAuthMode(authMode === "signup" ? "signin" : "signup"); setAuthMessage(""); }}>{authMode === "signup" ? "sign in" : "create one"}</button></p>}
      {authMode === "forgot" && <p className="switch-auth">remembered it? <button type="button" onClick={() => { setAuthMode("signin"); setAuthMessage(""); }}>sign in</button></p>}
      <div className="privacy-note"><span className="privacy-dot"/> YOUR ENTRIES ARE PRIVATE BY DEFAULT</div>
    </form>
  </main>;

  return <main className={`app-shell theme-${theme}`}>
    <header className="topbar">
      <button className="wordmark small" onClick={() => {setSection("all");setMobileMenu(false)}}>unsent<span>.</span></button>
      <div className="top-meta"><span className="live-dot"/> PERSONAL SPACE / {entries.length.toString().padStart(3,"0")} ENTRIES</div>
      <div className="top-actions">
        <button className="icon-button" aria-label="search" onClick={() => document.getElementById("search-input")?.focus()}><Search size={18}/></button>
        <button className="icon-button" aria-label="settings" onClick={() => setSection("settings")}><Settings2 size={18}/></button>
        <button className="avatar" title={session.user.email}>{session.user.email?.[0]?.toUpperCase() || "U"}</button>
      </div>
      <button className="mobile-menu-button" onClick={() => setMobileMenu(!mobileMenu)}><Menu/></button>
    </header>

    <div className="app-layout">
      <aside className={`sidebar ${mobileMenu ? "open" : ""}`}>
        <div className="side-label">YOUR SPACE <span>↘</span></div>
        <button className={section==="all"?"nav-item active":"nav-item"} onClick={()=>{setSection("all");setMobileMenu(false)}}><Grid2X2 size={16}/> all entries <span>{entries.length}</span></button>
        {kinds.map(k => <button key={k} className={section===k?"nav-item active":"nav-item"} onClick={()=>{setSection(k);setMobileMenu(false)}}><span className="nav-symbol">{k==="letter"?"↗":k==="fragment"?"✳":k==="message"?"⌁":"◌"}</span>{k}<span>{entries.filter(e=>e.kind===k).length}</span></button>)}
        <button className={section==="people"?"nav-item active":"nav-item"} onClick={()=>{setSection("people");setMobileMenu(false)}}><span className="nav-symbol">◎</span> people <span>{new Set(entries.filter(e=>e.person).map(e=>e.person)).size}</span></button>
        <div className="side-rule"/>
        <button className="nav-item random-nav" onClick={chooseRandom}><Shuffle size={16}/> random memory <ArrowUpRight size={13}/></button>
        <div className="sidebar-bottom">
          <div className="side-label">APPEARANCE</div>
          <div className="theme-switch">
            {["signal","paper","mono"].map(t=><button key={t} className={theme===t?"selected":""} onClick={()=>changeTheme(t)}>{t}</button>)}
          </div>
          <button className="nav-item logout" onClick={signOut}><LogOut size={15}/> sign out</button>
          <div className="version">UNSENT® — BUILD 001</div>
        </div>
      </aside>

      <section className="main-content">
        <div className="hero-strip">
          <div className="hero-copy">
            <p className="eyebrow">A PLACE FOR THINGS THAT NEVER LEFT.</p>
            <h1>say it here<span>.</span></h1>
            <p className="hero-sub">the words don't need a destination.</p>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/>
            <div className="art-sticker">NO<br/>SEND<br/>ZONE</div><div className="art-cross">×</div>
            <div className="art-caption">TRANSMISSION<br/>FAILED / GOOD</div>
          </div>
          <div className="hero-index">01 — 04<br/>OPEN CHANNEL</div>
        </div>

        {section === "settings" ? <div className="settings-view">
          <p className="eyebrow">CONTROL ROOM / 04</p><h2>your settings<span>.</span></h2>
          <div className="settings-row"><div><b>appearance</b><p>pick the frequency that feels right.</p></div><div className="theme-switch">{["signal","paper","mono"].map(t=><button key={t} className={theme===t?"selected":""} onClick={()=>changeTheme(t)}>{t}</button>)}</div></div>
          <div className="settings-row"><div><b>account</b><p>{session.user.email}</p></div><button className="text-button" onClick={signOut}>sign out <ArrowUpRight size={14}/></button></div>
          <div className="settings-row"><div><b>privacy</b><p>your entries are private. only your account can access them.</p></div><span className="privacy-pill">LOCKED <Check size={13}/></span></div>
        </div> : <>
          <div className="section-heading">
            <div><p className="eyebrow">THE COLLECTION / {section.toUpperCase()}</p><h2>{section==="all"?"recent transmissions":section==="people"?"the people folder":section}<span>.</span></h2></div>
            <button className="button-primary create-button" onClick={openNew}><Plus size={17}/> write something</button>
          </div>
          <div className="collection-tools">
            <div className="search-box"><Search size={16}/><input id="search-input" value={query} onChange={e=>setQuery(e.target.value)} placeholder="search your unsent..." /></div>
            <span className="result-count">{filtered.length} RESULTS <SlidersHorizontal size={13}/></span>
          </div>
          {loading ? <div className="empty-state">loading your little universe...</div> : filtered.length ? <div className="entry-grid">
            {filtered.map((entry,i)=><button className={`entry-card card-${i%4}`} key={entry.id} onClick={()=>openEdit(entry)} style={{"--entry-color":entry.color} as React.CSSProperties}>
              <div className="entry-top"><span>{entry.kind.toUpperCase()} / {String(entries.length-i).padStart(3,"0")}</span><span>{dateLabel(entry.updated_at)}</span></div>
              <div className="entry-title">{entry.title}</div>
              <p>{excerpt(entry.body)}</p>
              <div className="entry-bottom"><span>{entry.person ? `TO: ${entry.person}` : "NO RECIPIENT"}</span><ArrowUpRight size={16}/></div>
            </button>)}
          </div> : <div className="empty-state"><div className="empty-glyph">∅</div><h3>nothing here. yet.</h3><p>the blank page is yours. put something in it.</p><button className="text-button" onClick={openNew}>write the first one <ArrowUpRight size={14}/></button></div>}
        </>}
        <footer className="app-footer"><span>UNSENT® / A PRIVATE PLACE ON A VERY LOUD INTERNET.</span><span>MADE FOR THE UNSAID <Asterisk size={13}/></span></footer>
      </section>
    </div>

    {editorOpen && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setEditorOpen(false)}}><section className="editor-modal">
      <div className="editor-top"><span>{editing?"EDIT TRANSMISSION":"NEW TRANSMISSION"} / UNSENT®</span><button className="icon-button" onClick={()=>setEditorOpen(false)}><X/></button></div>
      <div className="editor-heading"><p className="eyebrow">NO ONE IS WAITING FOR THIS.</p><h2>let it out<span>.</span></h2></div>
      <input className="title-input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="give it a name (or don't)"/>
      <textarea autoFocus value={body} onChange={e=>setBody(e.target.value)} placeholder="start anywhere. stop whenever."/>
      <div className="editor-options">
        <label>TYPE<select value={kind} onChange={e=>setKind(e.target.value)}>{kinds.map(k=><option key={k}>{k}</option>)}</select></label>
        <label>TO / ABOUT<input value={person} onChange={e=>setPerson(e.target.value)} placeholder="a name, or nobody"/></label>
      </div>
      <div className="color-row"><span>MOOD COLOR</span>{colors.map(c=><button key={c.value} aria-label={c.name} className={color===c.value?"color-dot chosen":"color-dot"} style={{background:c.value}} onClick={()=>setColor(c.value)}/>)}</div>
      <div className="editor-actions">{editing&&<button className="delete-button" onClick={()=>deleteEntry(editing)}><Trash2 size={15}/> delete</button>}<span className="autosave-note">PRIVATE BY DEFAULT · {body.length} CHARACTERS</span><button className="button-primary" disabled={saving||!body.trim()} onClick={saveEntry}>{saving?"saving...":"save this thought"} <ArrowUpRight size={16}/></button></div>
    </section></div>}

    {randomEntry && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setRandomEntry(null)}}><section className="random-modal" style={{"--entry-color":randomEntry.color} as React.CSSProperties}>
      <button className="icon-button close-random" onClick={()=>setRandomEntry(null)}><X/></button><p className="eyebrow">A MESSAGE FROM YOUR PAST SELF</p><h2>{randomEntry.title}</h2><p className="random-body">{randomEntry.body}</p><div className="random-foot">{dateLabel(randomEntry.created_at)} / {randomEntry.kind.toUpperCase()}</div><button className="text-button" onClick={()=>{setRandomEntry(null);openEdit(randomEntry)}}>open entry <ArrowUpRight size={14}/></button>
    </section></div>}
    {toast && <div className="toast"><Check size={15}/>{toast}</div>}
  </main>;
}
