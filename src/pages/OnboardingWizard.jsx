import { useState, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Code2, FolderOpen, Briefcase, Palette, Rocket, Layout,
  Check, ChevronRight, ChevronLeft, Eye, EyeOff, Plus, Trash2, Pencil,
  AlertCircle, Save, FileText, ChevronDown, Upload, X, ImageIcon, Link,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDraft } from '../context/DraftContext';
import { THEME_PRESETS, applyPreset } from '../context/AppearanceContext';
import { supabase } from '../supabase/client';

// ── Upload helper ─────────────────────────────────────────────
async function uploadToSupabase(file, path) {
  const { error } = await supabase.storage.from('assets').upload(path, file, { upsert: true });
  if (error) throw error;
  const { data } = supabase.storage.from('assets').getPublicUrl(path);
  return data.publicUrl;
}

// ── Image uploader widget ─────────────────────────────────────
function ImageUploader({ value, onChange, label, hint, maxMB = 5, folder = 'temp' }) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);
  const { user } = useAuth();

  const handleFile = useCallback(async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setUploadError('Please select an image file.'); return; }
    if (file.size > maxMB * 1024 * 1024) { setUploadError(`Max ${maxMB}MB.`); return; }
    setUploadError('');
    setUploading(true);
    try {
      const uid = user?.id || 'anon';
      const ext = file.name.split('.').pop();
      const url = await uploadToSupabase(file, `users/${uid}/${folder}/${Date.now()}.${ext}`);
      onChange(url);
    } catch (err) { setUploadError(err.message || 'Upload failed.'); }
    finally { setUploading(false); }
  }, [user, folder, maxMB, onChange]);

  return (
    <div className="flex flex-col gap-2">
      {label && <label className="admin-label">{label}</label>}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
        onClick={() => fileRef.current?.click()}
        className="border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all"
        style={{ borderColor: dragOver ? 'var(--color-accent)' : 'var(--color-border-bright)' }}>
        <input ref={fileRef} type="file" accept="image/*" onChange={e => handleFile(e.target.files[0])} className="hidden" />
        {uploading ? (
          <div className="flex items-center justify-center gap-2">
            <motion.span className="w-4 h-4 border-2 border-t-transparent rounded-full" style={{ borderColor: 'var(--color-accent)' }}
              animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
            <span className="font-body text-sm text-text-muted">Uploading…</span>
          </div>
        ) : value ? (
          <div className="flex items-center gap-3">
            <img src={value} alt="preview" className="w-12 h-12 object-cover rounded-lg shrink-0"
              onError={e => { e.target.style.display = 'none'; }} />
            <div className="text-left flex-1 min-w-0">
              <p className="font-body text-xs text-text-secondary truncate">{value.split('/').pop().slice(0,40)}</p>
              <p className="font-mono text-[10px] text-text-muted">Click to replace</p>
            </div>
            <button type="button" onClick={e => { e.stopPropagation(); onChange(''); }}
              className="p-1 rounded-lg text-text-muted hover:text-red-400 transition-colors shrink-0">
              <X size={14} />
            </button>
          </div>
        ) : (
          <>
            <Upload size={18} className="mx-auto mb-1.5 text-text-muted" />
            <p className="font-body text-sm text-text-secondary">
              <span style={{ color: 'var(--color-accent)' }} className="font-medium">Click to upload</span> or drag & drop
            </p>
            <p className="font-mono text-[10px] text-text-muted mt-1">PNG, JPG, WEBP — max {maxMB}MB</p>
          </>
        )}
      </div>
      <input type="url" value={value || ''} onChange={e => onChange(e.target.value)}
        placeholder="Or paste an image URL" className="admin-input text-xs" />
      {uploadError && <p className="font-mono text-xs text-red-400">{uploadError}</p>}
      {hint && <p className="font-mono text-[10px] text-text-muted">{hint}</p>}
    </div>
  );
}

// ── Resume uploader ───────────────────────────────────────────
function ResumeUploader({ value, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileRef = useRef(null);
  const { user } = useAuth();

  const handleFile = useCallback(async (file) => {
    if (!file) return;
    const allowed = ['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowed.includes(file.type)) { setUploadError('Only PDF or Word files allowed.'); return; }
    if (file.size > 10 * 1024 * 1024) { setUploadError('File must be under 10MB.'); return; }
    setUploadError('');
    setUploading(true);
    try {
      const uid = user?.id || 'anon';
      const ext = file.name.split('.').pop();
      const url = await uploadToSupabase(file, `users/${uid}/resume/cv.${ext}`);
      onChange(url);
    } catch (err) { setUploadError(err.message || 'Upload failed.'); }
    finally { setUploading(false); }
  }, [user, onChange]);

  return (
    <div className="flex flex-col gap-2">
      <div onClick={() => fileRef.current?.click()}
        className="border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all"
        style={{ borderColor: 'var(--color-border-bright)' }}
        onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--color-accent)'}
        onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--color-border-bright)'}>
        <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" onChange={e => handleFile(e.target.files[0])} className="hidden" />
        {uploading ? (
          <div className="flex items-center justify-center gap-2">
            <motion.span className="w-4 h-4 border-2 border-t-transparent rounded-full" style={{ borderColor: 'var(--color-accent)' }}
              animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
            <span className="font-body text-sm text-text-muted">Uploading…</span>
          </div>
        ) : (
          <>
            <Upload size={18} className="mx-auto mb-1.5 text-text-muted" />
            <p className="font-body text-sm text-text-secondary">
              <span style={{ color: 'var(--color-accent)' }} className="font-medium">Click to upload</span> your resume
            </p>
            <p className="font-mono text-[10px] text-text-muted mt-1">PDF, DOC, DOCX — max 10MB</p>
          </>
        )}
      </div>
      <input type="url" value={value || ''} onChange={e => onChange(e.target.value)}
        placeholder="Or paste a Google Drive / PDF link" className="admin-input text-xs" />
      {value && value !== '#' && (
        <a href={value} target="_blank" rel="noopener noreferrer"
          className="font-mono text-xs hover:underline flex items-center gap-1" style={{ color: 'var(--color-accent)' }}>
          <FileText size={12} /> View current file
        </a>
      )}
      {uploadError && <p className="font-mono text-xs text-red-400">{uploadError}</p>}
    </div>
  );
}

// ── Media manager (project gallery) ──────────────────────────
function MediaManager({ media = [], onChange }) {
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileRef = useRef(null);
  const { user } = useAuth();

  const addUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    const isVideo = /\.(mp4|webm|mov|ogg)$/i.test(trimmed);
    onChange([...media, { url: trimmed, type: isVideo ? 'video' : 'image', caption: '' }]);
    setUrlInput('');
  };

  const handleFiles = useCallback(async (files) => {
    if (!files?.length) return;
    setUploadError('');
    setUploading(true);
    try {
      const uid = user?.id || 'anon';
      const newItems = [];
      for (const file of Array.from(files)) {
        const isImage = file.type.startsWith('image/');
        const isVideo = file.type.startsWith('video/');
        if (!isImage && !isVideo) continue;
        if (file.size > 50 * 1024 * 1024) { setUploadError('Files must be under 50MB each.'); continue; }
        const ext = file.name.split('.').pop();
        const path = `users/${uid}/projects/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const url = await uploadToSupabase(file, path);
        newItems.push({ url, type: isVideo ? 'video' : 'image', caption: '' });
      }
      onChange([...media, ...newItems]);
    } catch (err) { setUploadError(err.message || 'Upload failed.'); }
    finally { setUploading(false); }
  }, [user, media, onChange]);

  const removeItem     = idx => onChange(media.filter((_, i) => i !== idx));
  const updateCaption  = (idx, val) => onChange(media.map((m, i) => i === idx ? { ...m, caption: val } : m));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
          className="admin-btn-secondary text-xs flex-shrink-0">
          {uploading ? (
            <motion.span className="w-3.5 h-3.5 border border-t-transparent rounded-full" style={{ borderColor: 'var(--color-accent)' }}
              animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
          ) : <Upload size={13} />}
          {uploading ? 'Uploading…' : 'Upload files'}
        </button>
        <input ref={fileRef} type="file" accept="image/*,video/*" multiple
          onChange={e => handleFiles(e.target.files)} className="hidden" />
        <input value={urlInput} onChange={e => setUrlInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addUrl()}
          placeholder="Or paste image/video URL — press Enter" className="admin-input text-xs flex-1" />
        <button type="button" onClick={addUrl} className="admin-btn-secondary text-xs flex-shrink-0">
          <Link size={13} /> Add
        </button>
      </div>
      {uploadError && <p className="font-mono text-xs text-red-400">{uploadError}</p>}
      {media.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {media.map((item, idx) => (
            <div key={idx} className="relative group rounded-xl overflow-hidden border aspect-video"
              style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-bg-secondary)' }}>
              {item.type === 'video'
                ? <video src={item.url} className="w-full h-full object-cover" muted />
                : <img src={item.url} alt={item.caption || "media"} className="w-full h-full object-cover"
                    onError={e => { e.target.src = 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=200&q=40'; }} />}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2"
                style={{ backgroundColor: 'color-mix(in srgb, var(--color-bg-primary) 70%, transparent)' }}>
                <button onClick={() => removeItem(idx)}
                  className="self-end w-5 h-5 rounded-full bg-red-500/90 text-white flex items-center justify-center">
                  <X size={10} />
                </button>
                <input value={item.caption || ''} onChange={e => updateCaption(idx, e.target.value)}
                  placeholder="Caption…"
                  className="w-full rounded px-2 py-1 font-body text-[10px] focus:outline-none"
                  style={{ backgroundColor: 'color-mix(in srgb, var(--color-bg-primary) 80%, transparent)', border: '1px solid var(--color-border)', color: 'var(--color-text-secondary)' }}
                  onClick={e => e.stopPropagation()} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="border border-dashed rounded-xl p-5 text-center" style={{ borderColor: 'var(--color-border)' }}>
          <ImageIcon size={18} className="mx-auto mb-1.5 text-text-muted" />
          <p className="font-body text-xs text-text-muted">No media yet — upload files or paste URLs above</p>
          <p className="font-mono text-[10px] text-text-muted mt-1">Multiple file selection supported</p>
        </div>
      )}
    </div>
  );
}

// ── Steps ─────────────────────────────────────────────────────
const STEPS = [
  { id: 'profile',    label: 'Profile',    icon: User,       desc: 'Your personal info' },
  { id: 'skills',     label: 'Skills',     icon: Code2,      desc: 'What you can do' },
  { id: 'projects',   label: 'Projects',   icon: FolderOpen, desc: 'Your work' },
  { id: 'experience', label: 'Experience', icon: Briefcase,  desc: 'Your journey' },
  { id: 'content',    label: 'Site Text',  icon: Layout,     desc: 'Headings & labels' },
  { id: 'theme',      label: 'Theme',      icon: Palette,    desc: 'How it looks' },
  { id: 'deploy',     label: 'Deploy',     icon: Rocket,     desc: 'Go live' },
];

// ── Shared primitives ─────────────────────────────────────────
const Input = ({ label, hint, ...props }) => (
  <div>
    {label && <label className="admin-label">{label}</label>}
    <input className="admin-input" {...props} />
    {hint && <p className="font-mono text-[10px] text-text-muted mt-1">{hint}</p>}
  </div>
);

const Textarea = ({ label, hint, ...props }) => (
  <div>
    {label && <label className="admin-label">{label}</label>}
    <textarea className="admin-input resize-none" {...props} />
    {hint && <p className="font-mono text-[10px] text-text-muted mt-1">{hint}</p>}
  </div>
);

// ── Emoji picker ──────────────────────────────────────────────
const EMOJI_GROUPS = [
  { label: 'Tech',        emojis: ['💻','🖥️','📱','⌨️','🖱️','📡','🔌','🔋','💾','💿','🕹️','📲','🛰️','🖨️','⚡','🔧'] },
  { label: 'Engineering', emojis: ['⚙️','🔩','🛠️','🔭','🔬','🧲','💡','🏗️','⚗️','🧪','🌡️','🧮','📐','📏','🔦','🪛'] },
  { label: 'Design',      emojis: ['🎨','🖌️','✏️','✍️','📷','📸','🎬','🖼️','🎭','🖍️','📐','🎯','🖊️','🎪','🎠','🎨'] },
  { label: 'Business',    emojis: ['💼','📊','📈','📉','📋','💰','💳','🤝','📞','📨','🗃️','📌','📎','✉️','🗂️','📠'] },
  { label: 'Education',   emojis: ['📚','📖','🎓','📝','📓','📔','📕','📗','📘','📙','🏫','🧠','💬','🗣️','🔍','🏆'] },
  { label: 'Symbols',     emojis: ['🚀','✈️','🚗','🏠','🎯','🏆','🥇','🎉','💫','✨','⭐','🌟','💎','🔑','🛡️','⚓'] },
];

function EmojiPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState(0);
  return (
    <div className="relative">
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(p => !p)}
          className="flex items-center gap-2 px-3 py-2 admin-input w-auto text-xl">
          <span>{value || '⚡'}</span>
          <ChevronDown size={14} className="text-text-muted" />
        </button>
        <input type="text" value={value || ''} onChange={e => onChange(e.target.value)}
          placeholder="Type or pick →" className="admin-input flex-1" maxLength={8} />
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
            className="absolute left-0 top-full mt-2 z-50 rounded-2xl border border-border shadow-card-hover overflow-hidden"
            style={{ backgroundColor: 'var(--color-bg-secondary)', minWidth: '300px' }}>
            <div className="flex overflow-x-auto border-b border-border px-2 pt-2 gap-1">
              {EMOJI_GROUPS.map((g, i) => (
                <button key={g.label} onClick={() => setActiveGroup(i)}
                  className="shrink-0 px-3 py-1.5 rounded-t-lg font-mono text-[10px] transition-all"
                  style={activeGroup === i ? { backgroundColor: 'var(--color-accent)', color: 'var(--color-bg-primary)' } : { color: 'var(--color-text-muted)' }}>
                  {g.label}
                </button>
              ))}
            </div>
            <div className="p-3 grid grid-cols-8 gap-1">
              {EMOJI_GROUPS[activeGroup].emojis.map(e => (
                <button key={e} onClick={() => { onChange(e); setOpen(false); }}
                  className="text-xl p-1.5 rounded-lg hover:scale-110 transition-transform hover:bg-white/5">{e}</button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ScoreSlider({ value, onChange }) {
  const pct = (value / 10) * 100;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label className="admin-label mb-0">Proficiency</label>
        <span className="font-display font-bold text-base" style={{ color: 'var(--color-accent)' }}>
          {value}<span className="font-mono text-xs text-text-muted">/10</span>
        </span>
      </div>
      <input type="range" min={1} max={10} step={1} value={value}
        onChange={e => onChange(+e.target.value)}
        className="w-full h-2 rounded-full appearance-none cursor-pointer"
        style={{ background: `linear-gradient(90deg, var(--color-accent) ${pct}%, var(--color-border-bright) ${pct}%)` }} />
      <div className="flex justify-between px-0.5">
        {[1,2,3,4,5,6,7,8,9,10].map(n => <span key={n} className="font-mono text-[9px] text-text-muted">{n}</span>)}
      </div>
    </div>
  );
}

// ── STEP 1: Profile ───────────────────────────────────────────
const PLATFORM_OPTIONS = [
  { value: 'github', label: 'GitHub' }, { value: 'linkedin', label: 'LinkedIn' },
  { value: 'twitter', label: 'Twitter/X' }, { value: 'youtube', label: 'YouTube' },
  { value: 'instagram', label: 'Instagram' }, { value: 'website', label: 'Website' },
  { value: 'credly', label: 'Credly' }, { value: 'dribbble', label: 'Dribbble' },
  { value: 'medium', label: 'Medium' }, { value: 'devto', label: 'Dev.to' },
  { value: 'other', label: 'Other' },
];

function SocialLinksEditor({ links, onChange }) {
  const add    = () => onChange([...links, { platform: 'other', label: '', url: '' }]);
  const remove = i  => onChange(links.filter((_, idx) => idx !== i));
  const update = (i, k, v) => onChange(links.map((l, idx) => idx === i ? { ...l, [k]: v } : l));
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="admin-label mb-0">Extra social links</p>
        <button type="button" onClick={add} className="admin-btn-secondary text-xs px-3 py-1.5">
          <Plus size={12} /> Add
        </button>
      </div>
      <p className="font-body text-xs text-text-muted">GitHub / LinkedIn / Twitter are above. Add extras here (Credly, YouTube, etc.)</p>
      <AnimatePresence>
        {links.map((link, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}
            className="grid grid-cols-[130px_1fr_1fr_auto] gap-2 items-end">
            <div>
              {i === 0 && <label className="admin-label">Platform</label>}
              <select value={link.platform}
                onChange={e => { update(i, 'platform', e.target.value); if (!link.label) update(i, 'label', PLATFORM_OPTIONS.find(o => o.value === e.target.value)?.label || ''); }}
                className="admin-input text-xs">
                {PLATFORM_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              {i === 0 && <label className="admin-label">Label</label>}
              <input value={link.label} onChange={e => update(i, 'label', e.target.value)} placeholder="My Profile" className="admin-input text-xs" />
            </div>
            <div>
              {i === 0 && <label className="admin-label">URL</label>}
              <input type="url" value={link.url} onChange={e => update(i, 'url', e.target.value)} placeholder="https://..." className="admin-input text-xs" />
            </div>
            <div className={i === 0 ? 'mt-5' : ''}>
              <button type="button" onClick={() => remove(i)}
                className="p-2.5 rounded-xl bg-bg-secondary border border-border text-text-muted hover:text-red-400 transition-all">
                <Trash2 size={13} />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      {links.length === 0 && <p className="font-body text-xs text-text-muted italic">No extra links yet.</p>}
    </div>
  );
}

function ProfileStep({ draft, updateInfo }) {
  const info = draft.info;
  const set  = k => e => updateInfo({ [k]: e.target.value });
  return (
    <div className="flex flex-col gap-5">
      <h2 className="font-display font-bold text-xl text-text-primary">Tell us about yourself</h2>

      <div className="admin-card">
        <ImageUploader label="Profile photo" value={info.avatar_url || ''}
          onChange={url => updateInfo({ avatar_url: url })}
          folder="avatar" hint="Upload or paste a URL" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Input label="First name *" value={info.first_name} onChange={set('first_name')} placeholder="Ali" />
        <Input label="Last name"    value={info.last_name}  onChange={set('last_name')}  placeholder="Benali" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Input label="Job title" value={info.title} onChange={set('title')} placeholder="Full Stack Developer" />
        <Input label="Tagline" value={info.tagline} onChange={set('tagline')} placeholder="& Problem Solver"
          hint='Shown next to title e.g. "& Creator"' />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Input label="Email" type="email" value={info.email} onChange={set('email')} placeholder="ali@example.com" />
        <Input label="Location" value={info.location} onChange={set('location')} placeholder="Tunis, Tunisia" />
      </div>
      <Textarea label="Short bio (shown in hero)" value={info.bio} onChange={set('bio')} rows={3}
        placeholder="I build high-performance web apps with a sharp focus on UX..." />
      <Textarea label="Extended bio (about section)" value={info.bio_extended} onChange={set('bio_extended')} rows={3}
        placeholder="More about your background, passions, and what drives you..." />

      {/* Core socials */}
      <div className="admin-card flex flex-col gap-3">
        <p className="admin-label mb-0">Main social profiles</p>
        <Input label="GitHub URL" value={info.github_url || ''} onChange={set('github_url')} placeholder="https://github.com/yourname" />
        <Input label="LinkedIn URL" value={info.linkedin_url || ''} onChange={set('linkedin_url')} placeholder="https://linkedin.com/in/yourname" />
        <Input label="Twitter/X URL" value={info.twitter_url || ''} onChange={set('twitter_url')} placeholder="https://twitter.com/yourname" />
      </div>

      {/* Resume */}
      <div className="admin-card flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <FileText size={14} style={{ color: 'var(--color-accent)' }} />
          <p className="admin-label mb-0">Resume / CV</p>
        </div>
        <ResumeUploader value={info.resume_url || ''} onChange={url => updateInfo({ resume_url: url })} />
      </div>

      {/* Extra socials */}
      <div className="admin-card">
        <SocialLinksEditor
          links={Array.isArray(info.social_links) ? info.social_links : []}
          onChange={links => updateInfo({ social_links: links })} />
      </div>
    </div>
  );
}

// ── STEP 2: Skills ────────────────────────────────────────────
const EMPTY_SKILL = { name: '', category: '', icon: '⚡', score: 7, description: '' };

function SkillForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState({ ...EMPTY_SKILL, ...initial });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  return (
    <div className="flex flex-col gap-4 p-4 rounded-xl border"
      style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border)' }}>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Skill name" value={form.name} onChange={e => set('name', e.target.value)} placeholder="React, SOLIDWORKS…" />
        <Input label="Category" value={form.category} onChange={e => set('category', e.target.value)} placeholder="Frontend, Design…" />
      </div>
      <div>
        <label className="admin-label">Icon (emoji)</label>
        <EmojiPicker value={form.icon} onChange={v => set('icon', v)} />
      </div>
      <ScoreSlider value={form.score} onChange={v => set('score', v)} />
      <Textarea label="Description (optional)" value={form.description} onChange={e => set('description', e.target.value)}
        rows={2} placeholder="Brief note about your experience level…" />
      <div className="flex gap-2 justify-end">
        {onCancel && <button onClick={onCancel} className="admin-btn-secondary text-sm">Cancel</button>}
        <button onClick={() => form.name.trim() && onSave(form)} className="admin-btn text-sm">
          <Save size={13} /> Save skill
        </button>
      </div>
    </div>
  );
}

function SkillsStep({ draft, addSkill, updateSkill, deleteSkill }) {
  const [mode, setMode] = useState('list'); // 'list' | 'add' | skill-id
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-xl text-text-primary">Your skills & expertise</h2>
        {mode === 'list' && (
          <button onClick={() => setMode('add')} className="admin-btn text-sm"><Plus size={14} /> Add skill</button>
        )}
      </div>
      {mode === 'add' && (
        <SkillForm initial={EMPTY_SKILL}
          onSave={skill => { addSkill({ ...skill, display_order: draft.skills.length }); setMode('list'); }}
          onCancel={() => setMode('list')} />
      )}
      <div className="flex flex-col gap-2">
        <AnimatePresence>
          {draft.skills.map(skill => (
            <motion.div key={skill.id}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}>
              {mode === skill.id ? (
                <SkillForm initial={skill}
                  onSave={updated => { updateSkill(skill.id, updated); setMode('list'); }}
                  onCancel={() => setMode('list')} />
              ) : (
                <div className="group flex items-center gap-3 px-4 py-3 rounded-xl border transition-all"
                  style={{ backgroundColor: 'var(--color-bg-card)', borderColor: 'var(--color-border)' }}>
                  <span className="text-xl shrink-0">{skill.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-display font-semibold text-sm text-text-primary">{skill.name}</span>
                      <span className="font-mono text-xs font-bold shrink-0 ml-2" style={{ color: 'var(--color-accent)' }}>{skill.score}/10</span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-border-bright)' }}>
                      <div className="h-full rounded-full" style={{ width: `${skill.score * 10}%`, background: 'linear-gradient(90deg, var(--color-accent), var(--color-accent-bright))' }} />
                    </div>
                    {skill.category && <p className="font-mono text-[10px] text-text-muted mt-1">{skill.category}</p>}
                  </div>
                  <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button onClick={() => setMode(skill.id)} className="p-1.5 rounded-lg text-text-muted transition-colors"
                      onMouseEnter={e => e.currentTarget.style.color = 'var(--color-accent)'}
                      onMouseLeave={e => e.currentTarget.style.color = ''}>
                      <Pencil size={13} />
                    </button>
                    <button onClick={() => deleteSkill(skill.id)} className="p-1.5 rounded-lg text-text-muted hover:text-red-400 transition-colors">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        {draft.skills.length === 0 && mode !== 'add' && (
          <p className="font-body text-sm text-text-muted text-center py-8">No skills yet — click "Add skill" above.</p>
        )}
      </div>
    </div>
  );
}

// ── STEP 3: Projects ──────────────────────────────────────────
const GRADIENTS = [
  { label: 'Violet → Blue',   value: 'from-violet-600/20 to-blue-600/10' },
  { label: 'Amber → Orange',  value: 'from-amber-600/20 to-orange-600/10' },
  { label: 'Teal → Cyan',     value: 'from-teal-600/20 to-cyan-600/10' },
  { label: 'Rose → Pink',     value: 'from-rose-600/20 to-pink-600/10' },
  { label: 'Green → Emerald', value: 'from-green-600/20 to-emerald-600/10' },
  { label: 'Blue → Indigo',   value: 'from-blue-600/20 to-indigo-600/10' },
];

const EMPTY_PROJECT = {
  title: '', description: '', tech: '', image_url: '', live_url: '', github_url: '',
  featured: false, gradient: GRADIENTS[0].value, display_order: 0,
  overview: '', challenge: '', solution: '', client: '', date: '', media: [],
};

function ProjectForm({ initial, onSave, onCancel }) {
  const techString = Array.isArray(initial.tech) ? initial.tech.join(', ') : initial.tech || '';
  const [form, setForm] = useState({ ...EMPTY_PROJECT, ...initial, tech: techString });
  const [tab, setTab] = useState('basic');
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const handleSave = () => {
    if (!form.title.trim()) return;
    onSave({ ...form, tech: form.tech.split(',').map(t => t.trim()).filter(Boolean) });
  };
  return (
    <div className="flex flex-col gap-4 p-4 rounded-xl border"
      style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border)' }}>
      <div className="flex gap-1 p-1 rounded-xl" style={{ backgroundColor: 'var(--color-bg-primary)' }}>
        {['basic', 'detail', 'media'].map(t => (
          <button key={t} type="button" onClick={() => setTab(t)}
            className="flex-1 py-1.5 rounded-lg font-mono text-xs transition-all capitalize"
            style={tab === t ? { backgroundColor: 'var(--color-accent)', color: 'var(--color-bg-primary)' } : { color: 'var(--color-text-muted)' }}>
            {t === 'basic' ? 'Basic Info' : t === 'detail' ? 'Detail Page' : `Media${form.media?.length ? ` (${form.media.length})` : ''}`}
          </button>
        ))}
      </div>

      {tab === 'basic' && (
        <div className="flex flex-col gap-3">
          <Input label="Project title" value={form.title} onChange={e => set('title', e.target.value)} placeholder="My Awesome Project" />
          <Textarea label="Short description" value={form.description} onChange={e => set('description', e.target.value)} rows={2}
            placeholder="What does this project do?" />
          <Input label="Tech stack (comma-separated)" value={form.tech} onChange={e => set('tech', e.target.value)}
            placeholder="React, Node.js, PostgreSQL" />
          <ImageUploader label="Cover image" value={form.image_url}
            onChange={url => set('image_url', url)}
            folder="projects/covers" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Live URL" value={form.live_url} onChange={e => set('live_url', e.target.value)} placeholder="https://myproject.com" />
            <Input label="GitHub URL" value={form.github_url} onChange={e => set('github_url', e.target.value)} placeholder="https://github.com/..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="admin-label">Card gradient</label>
              <select value={form.gradient} onChange={e => set('gradient', e.target.value)} className="admin-input">
                {GRADIENTS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
              </select>
            </div>
            <div className="flex flex-col justify-end">
              <label className="admin-label opacity-0 select-none">.</label>
              <div className="flex items-center gap-3 h-[46px]">
                <button type="button" onClick={() => set('featured', !form.featured)}
                  className="relative w-10 h-6 rounded-full transition-colors shrink-0"
                  style={{ backgroundColor: form.featured ? 'var(--color-accent)' : 'var(--color-border-bright)' }}>
                  <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform shadow-sm ${form.featured ? 'translate-x-5' : 'translate-x-1'}`} />
                </button>
                <span className="font-body text-sm text-text-secondary">Featured</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'detail' && (
        <div className="flex flex-col gap-3">
          <p className="font-mono text-[10px] text-text-muted">These appear on the project detail page. Leave blank to hide.</p>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Client / Company" value={form.client} onChange={e => set('client', e.target.value)} placeholder="Acme Corp" />
            <Input label="Date" value={form.date} onChange={e => set('date', e.target.value)} placeholder="November 2024" />
          </div>
          <Textarea label="Project overview" value={form.overview} onChange={e => set('overview', e.target.value)} rows={3}
            placeholder="Goals, context, and purpose of the project…" />
          <Textarea label="The challenge" value={form.challenge} onChange={e => set('challenge', e.target.value)} rows={2}
            placeholder="Main problem or constraint you faced…" />
          <Textarea label="The solution" value={form.solution} onChange={e => set('solution', e.target.value)} rows={2}
            placeholder="How you solved it…" />
        </div>
      )}

      {tab === 'media' && (
        <div className="flex flex-col gap-2">
          <p className="font-mono text-[10px] text-text-muted">Images and videos shown in the project detail gallery. Multi-select supported.</p>
          <MediaManager media={form.media || []} onChange={m => set('media', m)} />
        </div>
      )}

      <div className="flex gap-2 justify-end">
        {onCancel && <button onClick={onCancel} className="admin-btn-secondary text-sm">Cancel</button>}
        <button onClick={handleSave} className="admin-btn text-sm"><Save size={13} /> Save project</button>
      </div>
    </div>
  );
}

function ProjectsStep({ draft, addProject, updateProject, deleteProject }) {
  const [mode, setMode] = useState('list');
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-xl text-text-primary">Showcase your projects</h2>
        {mode === 'list' && (
          <button onClick={() => setMode('add')} className="admin-btn text-sm"><Plus size={14} /> Add project</button>
        )}
      </div>
      {mode === 'add' && (
        <ProjectForm initial={EMPTY_PROJECT}
          onSave={p => { addProject({ ...p, display_order: draft.projects.length }); setMode('list'); }}
          onCancel={() => setMode('list')} />
      )}
      <div className="flex flex-col gap-2">
        <AnimatePresence>
          {draft.projects.map(p => {
            const techArr = Array.isArray(p.tech) ? p.tech : [];
            return (
              <motion.div key={p.id}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}>
                {mode === p.id ? (
                  <ProjectForm initial={{ ...p, tech: techArr.join(', ') }}
                    onSave={updated => { updateProject(p.id, updated); setMode('list'); }}
                    onCancel={() => setMode('list')} />
                ) : (
                  <div className="group admin-card flex gap-3 hover:border-border-bright transition-all">
                    {p.image_url && (
                      <img src={p.image_url} alt={p.title} className="w-16 h-12 object-cover rounded-lg shrink-0"
                        onError={e => { e.target.style.display = 'none'; }} />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-display font-semibold text-sm text-text-primary truncate">{p.title}</p>
                        {p.featured && (
                          <span className="px-2 py-0.5 font-mono text-[10px] rounded-full shrink-0"
                            style={{ background: 'color-mix(in srgb, var(--color-accent) 15%, transparent)', color: 'var(--color-accent)' }}>
                            FEATURED
                          </span>
                        )}
                      </div>
                      <p className="font-body text-xs text-text-muted mt-0.5 line-clamp-1">{p.description}</p>
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {techArr.slice(0, 4).map(t => (
                          <span key={t} className="px-2 py-0.5 font-mono text-[10px] text-text-muted rounded"
                            style={{ backgroundColor: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)' }}>{t}</span>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-1.5 items-center opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <button onClick={() => setMode(p.id)} className="p-1.5 rounded-lg text-text-muted transition-colors"
                        onMouseEnter={e => e.currentTarget.style.color = 'var(--color-accent)'}
                        onMouseLeave={e => e.currentTarget.style.color = ''}>
                        <Pencil size={13} />
                      </button>
                      <button onClick={() => deleteProject(p.id)} className="p-1.5 rounded-lg text-text-muted hover:text-red-400 transition-colors">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
        {draft.projects.length === 0 && mode !== 'add' && (
          <p className="font-body text-sm text-text-muted text-center py-8">No projects yet — click "Add project" above.</p>
        )}
      </div>
    </div>
  );
}

// ── STEP 4: Experience ────────────────────────────────────────
const TYPES = ['Full-time', 'Part-time', 'Internship', 'Freelance', 'Education'];
const EMPTY_EXP = { role: '', company: '', company_url: '', period: '', location: '', type: 'Full-time', description: '', highlights: '' };

function ExpForm({ initial, onSave, onCancel }) {
  const hlString = Array.isArray(initial.highlights) ? initial.highlights.join('\n') : initial.highlights || '';
  const [form, setForm] = useState({ ...EMPTY_EXP, ...initial, highlights: hlString });
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  const handleSave = () => {
    if (!form.role.trim() || !form.company.trim()) return;
    onSave({ ...form, highlights: form.highlights.split('\n').map(h => h.trim()).filter(Boolean) });
  };
  return (
    <div className="flex flex-col gap-3 p-4 rounded-xl border"
      style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border)' }}>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Job title / role" value={form.role} onChange={set('role')} placeholder="Senior Frontend Engineer" />
        <Input label="Company / Institution" value={form.company} onChange={set('company')} placeholder="Vercel" />
        <Input label="Company URL" value={form.company_url} onChange={set('company_url')} placeholder="https://..." />
        <Input label="Period" value={form.period} onChange={set('period')} placeholder="2022 — Present" />
        <Input label="Location" value={form.location} onChange={set('location')} placeholder="Remote" />
        <div>
          <label className="admin-label">Type</label>
          <select value={form.type} onChange={set('type')} className="admin-input">
            {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <Textarea label="Description" value={form.description} onChange={set('description')} rows={2}
        placeholder="What you did, what you owned, the impact you had…" />
      <Textarea label="Highlights (one per line — shown as bullet points)"
        value={form.highlights} onChange={set('highlights')} rows={3}
        placeholder={"Reduced load time by 40%\nMentored 3 junior engineers"}
        hint="Each line becomes a bullet point on the timeline" />
      <div className="flex gap-2 justify-end">
        {onCancel && <button onClick={onCancel} className="admin-btn-secondary text-sm">Cancel</button>}
        <button onClick={handleSave} className="admin-btn text-sm"><Save size={13} /> Save entry</button>
      </div>
    </div>
  );
}

function ExperienceStep({ draft, addExperience, updateExperience, deleteExperience }) {
  const [mode, setMode] = useState('list');
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-xl text-text-primary">Your professional journey</h2>
        {mode === 'list' && (
          <button onClick={() => setMode('add')} className="admin-btn text-sm"><Plus size={14} /> Add entry</button>
        )}
      </div>
      {mode === 'add' && (
        <ExpForm initial={EMPTY_EXP}
          onSave={exp => { addExperience({ ...exp, display_order: draft.experience.length }); setMode('list'); }}
          onCancel={() => setMode('list')} />
      )}
      <div className="flex flex-col gap-2">
        <AnimatePresence>
          {draft.experience.map(exp => (
            <motion.div key={exp.id}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}>
              {mode === exp.id ? (
                <ExpForm
                  initial={{ ...exp, highlights: Array.isArray(exp.highlights) ? exp.highlights.join('\n') : exp.highlights }}
                  onSave={updated => { updateExperience(exp.id, updated); setMode('list'); }}
                  onCancel={() => setMode('list')} />
              ) : (
                <div className="group admin-card flex gap-3 hover:border-border-bright transition-all">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display font-semibold text-sm text-text-primary">{exp.role}</p>
                        <p className="font-body text-xs" style={{ color: 'var(--color-accent)' }}>{exp.company}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="font-mono text-xs text-text-muted">{exp.period}</span>
                        <span className="px-2 py-0.5 font-mono text-[10px] text-text-muted rounded"
                          style={{ backgroundColor: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)' }}>{exp.type}</span>
                      </div>
                    </div>
                    <p className="font-body text-xs text-text-muted mt-1 line-clamp-2">{exp.description}</p>
                  </div>
                  <div className="flex gap-1.5 items-center opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button onClick={() => setMode(exp.id)} className="p-1.5 rounded-lg text-text-muted transition-colors"
                      onMouseEnter={e => e.currentTarget.style.color = 'var(--color-accent)'}
                      onMouseLeave={e => e.currentTarget.style.color = ''}>
                      <Pencil size={13} />
                    </button>
                    <button onClick={() => deleteExperience(exp.id)} className="p-1.5 rounded-lg text-text-muted hover:text-red-400 transition-colors">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        {draft.experience.length === 0 && mode !== 'add' && (
          <p className="font-body text-sm text-text-muted text-center py-8">No experience entries yet.</p>
        )}
      </div>
    </div>
  );
}

// ── STEP 5: Site Content ──────────────────────────────────────
function ContentStep({ draft, updateSiteContent }) {
  const sc = draft.siteContent;
  const set = k => e => updateSiteContent({ [k]: e.target.value });
  const [open, setOpen] = useState({ hero: true });
  const toggle = id => setOpen(p => ({ ...p, [id]: !p[id] }));

  const sections = [
    { id: 'hero', label: '🏠 Hero', fields: [
        { key: 'hero_badge',         label: 'Badge text',         placeholder: 'Open to opportunities' },
        { key: 'hero_cta_primary',   label: 'Primary button',     placeholder: 'View My Work' },
        { key: 'hero_cta_secondary', label: 'Secondary button',   placeholder: 'Get in Touch' },
        { key: 'hero_resume_label',  label: 'Resume button text', placeholder: 'Download CV' },
    ]},
    { id: 'about', label: '👤 About', fields: [
        { key: 'about_eyebrow', label: 'Eyebrow label',           placeholder: 'About Me' },
        { key: 'about_title1',  label: 'Title line 1',            placeholder: 'Passion meets' },
        { key: 'about_title2',  label: 'Title line 2 (gradient)', placeholder: 'purpose' },
        { key: 'stat1_value',   label: 'Stat 1 — value',          placeholder: '5+',   short: true },
        { key: 'stat1_label',   label: 'Stat 1 — label',          placeholder: 'Years Experience', short: true },
        { key: 'stat2_value',   label: 'Stat 2 — value',          placeholder: '40+',  short: true },
        { key: 'stat2_label',   label: 'Stat 2 — label',          placeholder: 'Projects Completed', short: true },
        { key: 'stat3_value',   label: 'Stat 3 — value',          placeholder: '20+',  short: true },
        { key: 'stat3_label',   label: 'Stat 3 — label',          placeholder: 'Happy Clients', short: true },
        { key: 'stat4_value',   label: 'Stat 4 — value',          placeholder: '3',    short: true },
        { key: 'stat4_label',   label: 'Stat 4 — label',          placeholder: 'Awards Won', short: true },
    ]},
    { id: 'projects', label: '📁 Projects', fields: [
        { key: 'projects_eyebrow', label: 'Eyebrow label', placeholder: 'Portfolio' },
        { key: 'projects_title1',  label: 'Title line 1',  placeholder: 'Work that' },
        { key: 'projects_title2',  label: 'Title line 2',  placeholder: 'speaks for itself' },
    ]},
    { id: 'contact', label: '✉️ Contact', fields: [
        { key: 'contact_eyebrow',       label: 'Eyebrow label',   placeholder: 'Contact' },
        { key: 'contact_title1',        label: 'Title line 1',    placeholder: "Let's create something" },
        { key: 'contact_title2',        label: 'Title line 2',    placeholder: 'together' },
        { key: 'contact_submit_label',  label: 'Submit button',   placeholder: 'Send Message' },
    ]},
    { id: 'footer', label: '🔻 Footer', fields: [
        { key: 'footer_tagline', label: 'Footer tagline', placeholder: 'Built with love and React' },
    ]},
  ];

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-display font-bold text-xl text-text-primary">Site text & labels</h2>
        <p className="font-body text-sm text-text-muted mt-1">All defaults are good — only change what you want to personalise.</p>
      </div>
      {sections.map(section => (
        <div key={section.id} className="admin-card overflow-hidden">
          <button onClick={() => toggle(section.id)}
            className="w-full flex items-center justify-between p-1 hover:opacity-80 transition-opacity">
            <p className="font-display font-semibold text-sm text-text-primary">{section.label}</p>
            <ChevronDown size={15} className="text-text-muted transition-transform duration-200"
              style={{ transform: open[section.id] ? 'rotate(180deg)' : 'rotate(0deg)' }} />
          </button>
          {open[section.id] && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t pt-4"
              style={{ borderColor: 'var(--color-border)' }}>
              {section.fields.map(f => (
                <div key={f.key} className={f.short ? '' : 'sm:col-span-2'}>
                  <Input label={f.label} value={sc[f.key] ?? ''} onChange={set(f.key)} placeholder={f.placeholder} />
                </div>
              ))}
            </motion.div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── STEP 6: Theme ─────────────────────────────────────────────
function ThemeStep({ draft, updateAppearance }) {
  const selected = draft.appearance.preset_id;
  const handleSelect = id => { updateAppearance({ preset_id: id }); applyPreset(id); };
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-display font-bold text-xl text-text-primary">Choose your color theme</h2>
        <p className="font-body text-sm text-text-muted mt-1">Click a theme to preview it live on this page.</p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {THEME_PRESETS.map(preset => {
          const v = preset.vars;
          const isSelected = selected === preset.id;
          return (
            <motion.button key={preset.id} onClick={() => handleSelect(preset.id)}
              whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.97 }}
              className="relative flex flex-col gap-2 p-4 rounded-2xl border text-left transition-all"
              style={{ backgroundColor: v['--color-bg-card'], borderColor: isSelected ? v['--color-accent'] : v['--color-border'],
                       boxShadow: isSelected ? `0 0 0 2px ${v['--color-accent']}` : 'none' }}>
              {isSelected && (
                <div className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: v['--color-accent'] }}>
                  <Check size={11} style={{ color: v['--color-bg-primary'] }} />
                </div>
              )}
              <div className="w-full rounded-xl overflow-hidden" style={{ backgroundColor: v['--color-bg-primary'], height: 70 }}>
                <div className="flex items-center px-2 py-1.5" style={{ borderBottom: `1px solid ${v['--color-border']}` }}>
                  <div className="w-10 h-1.5 rounded-full" style={{ backgroundColor: v['--color-accent'] }} />
                </div>
                <div className="px-2 pt-1.5 flex flex-col gap-1">
                  <div className="w-16 h-2 rounded-full" style={{ backgroundColor: v['--color-text-primary'], opacity: 0.6 }} />
                  <div className="h-3 w-12 rounded-full flex items-center justify-center" style={{ backgroundColor: v['--color-accent'] }}>
                    <div className="w-6 h-1 rounded" style={{ backgroundColor: v['--color-bg-primary'] }} />
                  </div>
                </div>
              </div>
              <p className="font-display font-semibold text-xs" style={{ color: v['--color-text-primary'] }}>
                {preset.emoji} {preset.label}
              </p>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

// ── STEP 7: Deploy ────────────────────────────────────────────
function DeployStep({ draft, onDeploy, deploying, deployError }) {
  const { user, checkSlug } = useAuth();
  const [slug, setSlug]         = useState('');
  const [slugState, setSlugState] = useState(null);
  const [slugMsg, setSlugMsg]   = useState('');
  const navigate = useNavigate();

  const handleSlugChange = async val => {
    const clean = val.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
    setSlug(clean);
    if (clean.length < 3) { setSlugState(null); return; }
    setSlugState('checking');
    const { available, error } = await checkSlug(clean);
    setSlugState(available ? 'ok' : 'error');
    setSlugMsg(error || '');
  };

  const hasName = !!(draft.info.first_name || draft.info.name);
  const readyToDeploy = slugState === 'ok' && hasName && !!user;

  return (
    <div className="flex flex-col gap-6">
      <h2 className="font-display font-bold text-xl text-text-primary">Choose your portfolio URL</h2>

      {!user && (
        <div className="flex items-center gap-3 p-4 rounded-xl"
          style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)' }}>
          <AlertCircle size={16} className="text-red-400 shrink-0" />
          <p className="font-body text-sm text-red-400">
            You need to <button onClick={() => navigate('/')} className="underline font-semibold">sign in</button> before deploying.
          </p>
        </div>
      )}
      {user && !hasName && (
        <div className="flex items-center gap-3 p-4 rounded-xl"
          style={{ background: 'rgba(234,179,8,0.1)', border: '1px solid rgba(234,179,8,0.3)' }}>
          <AlertCircle size={16} className="text-yellow-400 shrink-0" />
          <p className="font-body text-sm text-yellow-400">Go back to <strong>Profile</strong> and enter at least your first name.</p>
        </div>
      )}

      <div>
        <label className="admin-label">Your portfolio URL</label>
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm text-text-muted whitespace-nowrap">yoursite.com/</span>
          <input value={slug} onChange={e => handleSlugChange(e.target.value)}
            placeholder="yourname" maxLength={30} className="admin-input"
            style={{ borderColor: slugState === 'ok' ? 'rgba(34,197,94,0.5)' : slugState === 'error' ? 'rgba(239,68,68,0.5)' : undefined }} />
          {slugState === 'checking' && (
            <motion.span className="w-4 h-4 border-2 rounded-full shrink-0"
              style={{ borderColor: 'var(--color-border-bright)', borderTopColor: 'var(--color-accent)' }}
              animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
          )}
          {slugState === 'ok'    && <Check size={16} className="text-green-400 shrink-0" />}
          {slugState === 'error' && <AlertCircle size={16} className="text-red-400 shrink-0" />}
        </div>
        {slugMsg && (
          <p className={`font-mono text-xs mt-1.5 ${slugState === 'ok' ? 'text-green-400' : 'text-red-400'}`}>
            {slugState === 'ok' ? '✓ Available!' : `✗ ${slugMsg}`}
          </p>
        )}
        <p className="font-mono text-xs text-text-muted mt-1">Lowercase letters, numbers, hyphens. 3–30 characters.</p>
      </div>

      {/* Summary */}
      <div className="p-4 rounded-xl border flex flex-col gap-2"
        style={{ backgroundColor: 'var(--color-bg-card)', borderColor: 'var(--color-border)' }}>
        <p className="font-mono text-xs text-text-muted uppercase tracking-widest mb-1">What will be deployed</p>
        {[
          { label: 'Name',       value: `${draft.info.first_name} ${draft.info.last_name}`.trim() || draft.info.name },
          { label: 'Title',      value: draft.info.title },
          { label: 'Skills',     value: `${draft.skills.length} skill${draft.skills.length !== 1 ? 's' : ''}` },
          { label: 'Projects',   value: `${draft.projects.length} project${draft.projects.length !== 1 ? 's' : ''}` },
          { label: 'Experience', value: `${draft.experience.length} entr${draft.experience.length !== 1 ? 'ies' : 'y'}` },
          { label: 'Theme',      value: THEME_PRESETS.find(p => p.id === draft.appearance.preset_id)?.label || draft.appearance.preset_id },
        ].map(({ label, value }) => (
          <div key={label} className="flex items-center justify-between">
            <span className="font-mono text-xs text-text-muted">{label}</span>
            <span className="font-body text-sm text-text-primary">{value || '—'}</span>
          </div>
        ))}
      </div>

      {deployError && (
        <div className="flex items-center gap-3 p-4 rounded-xl"
          style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)' }}>
          <AlertCircle size={16} className="text-red-400 shrink-0" />
          <p className="font-body text-sm text-red-400">{deployError}</p>
        </div>
      )}

      <motion.button onClick={() => onDeploy(slug)} disabled={!readyToDeploy || deploying}
        className="btn-primary justify-center text-base py-4 disabled:opacity-50"
        whileHover={readyToDeploy ? { scale: 1.02 } : {}} whileTap={readyToDeploy ? { scale: 0.97 } : {}}>
        {deploying ? (
          <><motion.span className="w-5 h-5 border-2 rounded-full"
            style={{ borderColor: 'color-mix(in srgb, var(--color-bg-primary) 40%, transparent)', borderTopColor: 'var(--color-bg-primary)' }}
            animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
            Deploying…</>
        ) : <><Rocket size={18} /> Deploy portfolio</>}
      </motion.button>
    </div>
  );
}


// ── Inline auth flow for wizard (sign in / sign up + verify) ─
function WizardAuthFlow({ onSuccess }) {
  const { signIn, signUp, user } = useAuth();
  const [mode, setMode]       = useState('signin'); // 'signin' | 'signup' | 'verify'
  const [form, setForm]       = useState({ email: '', password: '', confirm: '' });
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // Auto-close when user becomes authenticated
  const navigate = useNavigate();
  if (user) { onSuccess(); return null; }

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    if (mode === 'signup' && form.password !== form.confirm) { setError('Passwords do not match.'); return; }
    if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setLoading(true);
    if (mode === 'signup') {
      const { error: err } = await signUp(form.email, form.password);
      if (err) { setError(err.message); setLoading(false); return; }
      setMode('verify');
      setLoading(false);
    } else {
      const { error: err } = await signIn(form.email, form.password);
      if (err) { setError(err.message === 'Invalid login credentials' ? 'Invalid email or password.' : err.message); setLoading(false); return; }
      onSuccess();
    }
  };

  if (mode === 'verify') {
    return (
      <div className="p-8 flex flex-col items-center gap-5 text-center">
        <div className="w-14 h-14 rounded-full flex items-center justify-center"
          style={{ background: 'color-mix(in srgb, var(--color-accent) 12%, transparent)', border: '2px solid color-mix(in srgb, var(--color-accent) 30%, transparent)' }}>
          <span className="text-2xl">📧</span>
        </div>
        <div>
          <h3 className="font-display font-bold text-xl text-text-primary mb-2">Check your inbox!</h3>
          <p className="font-body text-sm text-text-secondary">
            Verification link sent to<br />
            <span className="font-semibold" style={{ color: 'var(--color-accent)' }}>{form.email}</span>
          </p>
          <p className="font-body text-sm text-text-muted mt-2">Click the link, then come back and sign in.</p>
        </div>
        <motion.button onClick={() => { setMode('signin'); setForm(f => ({ ...f, password: '', confirm: '' })); }}
          className="btn-primary w-full justify-center" whileHover={{ scale: 1.02 }}>
          I verified — Sign in now
        </motion.button>
      </div>
    );
  }

  return (
    <div className="p-8 flex flex-col gap-5">
      <div>
        <h3 className="font-display font-bold text-xl text-text-primary">
          {mode === 'signup' ? 'Create your account' : 'Sign in to continue'}
        </h3>
        <p className="font-body text-sm text-text-muted mt-1">
          {mode === 'signup' ? 'Your draft is saved — create an account to deploy.' : 'Sign in to publish your portfolio.'}
        </p>
      </div>
      {error && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl"
          style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)' }}>
          <AlertCircle size={15} className="text-red-400 shrink-0" />
          <p className="font-body text-sm text-red-400">{error}</p>
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="admin-label">Email</label>
          <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
            placeholder="you@example.com" required className="admin-input" />
        </div>
        <div>
          <label className="admin-label">Password</label>
          <div className="relative">
            <input type={showPw ? 'text' : 'password'} value={form.password}
              onChange={e => set('password', e.target.value)}
              placeholder="Min. 8 characters" required className="admin-input pr-10" />
            <button type="button" onClick={() => setShowPw(p => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors">
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
        {mode === 'signup' && (
          <div>
            <label className="admin-label">Confirm password</label>
            <input type={showPw ? 'text' : 'password'} value={form.confirm}
              onChange={e => set('confirm', e.target.value)}
              placeholder="Repeat your password" required className="admin-input" />
          </div>
        )}
        <motion.button type="submit" disabled={loading}
          className="btn-primary justify-center w-full disabled:opacity-60"
          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
          {loading ? (
            <motion.span className="w-4 h-4 border-2 rounded-full"
              style={{ borderColor: 'color-mix(in srgb, var(--color-bg-primary) 40%, transparent)', borderTopColor: 'var(--color-bg-primary)' }}
              animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
          ) : mode === 'signup' ? 'Create account' : 'Sign in'}
        </motion.button>
      </form>
      <p className="font-body text-sm text-text-muted text-center">
        {mode === 'signup' ? 'Already have an account? ' : "Don't have an account? "}
        <button onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(''); }}
          className="font-semibold hover:underline" style={{ color: 'var(--color-accent)' }}>
          {mode === 'signup' ? 'Sign in' : 'Sign up free'}
        </button>
      </p>
    </div>
  );
}

// ── Main wizard ───────────────────────────────────────────────
export default function OnboardingWizard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, deployPortfolio } = useAuth();
  const {
    draft,
    updateInfo, updateSiteContent, updateAppearance,
    addSkill, updateSkill, deleteSkill,
    addProject, updateProject, deleteProject,
    addExperience, updateExperience, deleteExperience,
    clearDraft,
  } = useDraft();

  const [step, setStep]           = useState(location.state?.goToDeploy ? STEPS.length - 1 : 0);
  const [deploying, setDeploying] = useState(false);
  const [deployError, setDeployError] = useState('');
  const [deployed, setDeployed]   = useState(false);
  const [deployedSlug, setDeployedSlug] = useState('');
  const [showSignIn, setShowSignIn] = useState(false);

  const handleDeploy = async slug => {
    if (!user) { navigate('/'); return; }
    if (!slug) return;
    setDeploying(true);
    setDeployError('');
    try {
      const info = {
        ...draft.info,
        name: `${draft.info.first_name} ${draft.info.last_name}`.trim() || draft.info.name || slug,
      };
      const { error } = await deployPortfolio(slug, { ...draft, info });
      if (error) { console.error('Deploy error:', error); setDeployError(error); setDeploying(false); }
      else { clearDraft(); setDeployedSlug(slug); setDeployed(true); }
    } catch (err) {
      console.error('Deploy exception:', err);
      setDeployError(err.message || 'Unexpected error during deploy.');
      setDeploying(false);
    }
  };

  // Success screen
  if (deployed) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: 'var(--color-bg-primary)' }}>
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
          className="text-center flex flex-col items-center gap-6 max-w-md">
          <div className="w-20 h-20 rounded-full flex items-center justify-center"
            style={{ background: 'color-mix(in srgb, var(--color-accent) 15%, transparent)', border: '2px solid color-mix(in srgb, var(--color-accent) 30%, transparent)' }}>
            <Check size={40} style={{ color: 'var(--color-accent)' }} />
          </div>
          <div>
            <h1 className="font-display font-extrabold text-3xl text-text-primary mb-2">You're live! 🎉</h1>
            <p className="font-body text-text-secondary">Your portfolio is now public at:</p>
            <p className="font-mono text-lg mt-2" style={{ color: 'var(--color-accent)' }}>/{deployedSlug}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full">
            <motion.button onClick={() => navigate(`/${deployedSlug}`)} className="btn-primary flex-1 justify-center" whileHover={{ scale: 1.03 }}>
              View portfolio
            </motion.button>
            <motion.button onClick={() => navigate(`/${deployedSlug}/admin-space`)} className="btn-outline flex-1 justify-center" whileHover={{ scale: 1.03 }}>
              Go to admin panel
            </motion.button>
          </div>
        </motion.div>
      </div>
    );
  }

  const currentStep = STEPS[step];

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--color-bg-primary)' }}>
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 border-r shrink-0 p-6"
        style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border)' }}>
        <div className="mb-8">
          <button onClick={() => navigate('/')} className="font-display font-extrabold text-xl"
            style={{ color: 'var(--color-text-primary)' }}>
            Folio<span style={{ color: 'var(--color-accent)' }}>.</span>
          </button>
          <p className="font-body text-xs text-text-muted mt-1">Portfolio builder</p>
        </div>
        <div className="flex flex-col gap-1">
          {STEPS.map((s, i) => {
            const done = i < step; const active = i === step;
            return (
              <button key={s.id} onClick={() => i <= step && setStep(i)} disabled={i > step}
                className="flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-all"
                style={active ? { backgroundColor: 'color-mix(in srgb, var(--color-accent) 10%, transparent)', border: '1px solid color-mix(in srgb, var(--color-accent) 20%, transparent)' }
                       : done ? {} : { opacity: 0.4 }}>
                <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                  style={done ? { backgroundColor: '#22c55e' }
                         : { backgroundColor: active ? 'color-mix(in srgb, var(--color-accent) 15%, transparent)' : 'var(--color-bg-card)',
                             border: `1px solid ${active ? 'var(--color-accent)' : 'var(--color-border-bright)'}` }}>
                  {done ? <Check size={13} className="text-white" />
                         : <s.icon size={13} style={{ color: active ? 'var(--color-accent)' : 'var(--color-text-muted)' }} />}
                </div>
                <div>
                  <p className="font-display font-semibold text-sm" style={{ color: active ? 'var(--color-accent)' : 'var(--color-text-secondary)' }}>{s.label}</p>
                  <p className="font-body text-xs text-text-muted">{s.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-auto flex items-center gap-2 pt-4 border-t" style={{ borderColor: 'var(--color-border)' }}>
          <Save size={12} className="text-text-muted" />
          <p className="font-mono text-xs text-text-muted">Draft auto-saved locally</p>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center justify-between px-6 h-16 border-b shrink-0"
          style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-3 lg:hidden">
            <button onClick={() => navigate('/')} className="font-display font-bold text-sm" style={{ color: 'var(--color-accent)' }}>Folio.</button>
            <span className="font-mono text-xs text-text-muted">{currentStep.label}</span>
          </div>
          <span className="hidden lg:block font-mono text-xs text-text-muted">
            Step {step + 1} of {STEPS.length} — {currentStep.label}
          </span>
          <div className="flex items-center gap-3 ml-auto">
            {!user && (
              <motion.button onClick={() => setShowSignIn(true)}
                className="admin-btn text-sm py-2 px-3 flex items-center gap-2"
                whileHover={{ scale: 1.02 }}>
                Sign in to deploy
              </motion.button>
            )}
            <motion.button onClick={() => navigate('/preview')}
              className="btn-outline text-sm py-2 px-4 flex items-center gap-2"
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
              <Eye size={14} /> Preview
            </motion.button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 lg:p-10">
          <div className="max-w-2xl mx-auto">
            <AnimatePresence mode="wait">
              <motion.div key={step}
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}>
                {step === 0 && <ProfileStep    draft={draft} updateInfo={updateInfo} />}
                {step === 1 && <SkillsStep     draft={draft} addSkill={addSkill} updateSkill={updateSkill} deleteSkill={deleteSkill} />}
                {step === 2 && <ProjectsStep   draft={draft} addProject={addProject} updateProject={updateProject} deleteProject={deleteProject} />}
                {step === 3 && <ExperienceStep draft={draft} addExperience={addExperience} updateExperience={updateExperience} deleteExperience={deleteExperience} />}
                {step === 4 && <ContentStep    draft={draft} updateSiteContent={updateSiteContent} />}
                {step === 5 && <ThemeStep      draft={draft} updateAppearance={updateAppearance} />}
                {step === 6 && <DeployStep     draft={draft} onDeploy={handleDeploy} deploying={deploying} deployError={deployError} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>

        <footer className="flex items-center justify-between px-6 py-4 border-t shrink-0"
          style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border)' }}>
          <button onClick={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0}
            className="btn-outline text-sm py-2 px-4 flex items-center gap-2 disabled:opacity-30">
            <ChevronLeft size={15} /> Back
          </button>
          {step < STEPS.length - 1 && (
            <motion.button onClick={() => setStep(s => s + 1)} className="btn-primary text-sm"
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              Next <ChevronRight size={15} />
            </motion.button>
          )}
        </footer>
      </div>

      {/* ── Inline sign-in modal ─────────────────────────── */}
      <AnimatePresence>
        {showSignIn && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}
            onClick={() => setShowSignIn(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }} onClick={e => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border overflow-hidden"
              style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border-bright)' }}>
              <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg, var(--color-accent), var(--color-accent-bright))' }} />
              <WizardAuthFlow onSuccess={() => setShowSignIn(false)} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}