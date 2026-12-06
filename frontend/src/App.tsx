import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bell, Bot, Check, Coffee, Cpu, Lightbulb, MessageSquare, Moon, RefreshCw, Send, ShieldCheck, Sparkles, X } from 'lucide-react'

type Agent = { id: string; name: string; role: string; skills: string[]; color: string; activity: string }
type Idea = { id: string; title: string; summary: string; category: string; status: string; created_by: string; review?: { scores: Record<string, number>; average: number; flags: string[]; recommendation: string } | null; stages?: { name: string; owner_agent_id: string; position: number; status: string }[] }
type Provider = { id: string; model: string; quota_used_percent: number; enabled: boolean }
type Event = { id: number; actor: string; action: string; entity_id: string; created_at: string }
type Studio = { office_open_hkt: boolean; office_hours: string; agents: Agent[]; ideas: Idea[]; events: Event[]; providers: Provider[]; active_provider: string | null }

const API = import.meta.env.VITE_API_URL || '/api'
const starters = [
  { id: 'kitty', message: 'Give me a studio progress report and the next safe action.' },
  { id: 'conan', message: 'Pitch one original, endless game idea for adults.' },
  { id: 'ling', message: 'Suggest one useful, privacy-friendly daily-life app.' },
]

function App() {
  const [studio, setStudio] = useState<Studio | null>(null)
  const [error, setError] = useState('')
  const [token, setToken] = useState(localStorage.getItem('ownerToken') || '')
  const [selected, setSelected] = useState('kitty')
  const [message, setMessage] = useState('')
  const [reply, setReply] = useState('Welcome, Director. What should the team work on?')
  const [busy, setBusy] = useState(false)
  const [decision, setDecision] = useState('Reviewed concept and approve for discovery, with full safety and quality gates.')

  const load = useCallback(async () => {
    try {
      const response = await fetch(`${API}/studio`)
      if (!response.ok) throw new Error(`Studio request failed (${response.status})`)
      setStudio(await response.json())
      setError('')
    } catch (e) { setError(e instanceof Error ? e.message : 'Cannot reach the studio') }
  }, [])

  useEffect(() => { load(); const timer = window.setInterval(load, 20000); return () => clearInterval(timer) }, [load])
  const chosen = useMemo(() => studio?.agents.find(agent => agent.id === selected) || studio?.agents[0], [studio, selected])
  const auth = () => { if (!token) throw new Error('Save your owner token first.'); return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` } }

  async function act(path: string, body: unknown, method = 'POST') {
    setBusy(true)
    try {
      const response = await fetch(`${API}${path}`, { method, headers: auth(), body: JSON.stringify(body) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || 'Request failed')
      return data
    } finally { setBusy(false) }
  }

  async function sendChat() {
    try {
      const data = await act('/chat', { agent_id: selected, message })
      setReply(data.message); setMessage(''); await load()
    } catch (e) { setReply(e instanceof Error ? e.message : 'Message failed') }
  }

  async function decide(id: string, approved: boolean) {
    try { await act(`/ideas/${id}/${approved ? 'approve' : 'reject'}`, { comment: decision }); setReply(`${approved ? 'Approved' : 'Returned'} ${id}.`); await load() }
    catch (e) { setReply(e instanceof Error ? e.message : 'Decision failed') }
  }

  async function generateIdea() {
    try {
      const data = await act('/ideas/generate', { brief: message || 'Create one original, useful and ethical mobile concept with a simple core loop.', category: selected === 'ling' ? 'useful_app' : 'game', created_by: selected })
      setReply(`${data.id} was generated and is now waiting for owner approval.`); setMessage(''); await load()
    } catch (e) { setReply(e instanceof Error ? e.message : 'Idea generation failed') }
  }

  async function completeStage(id: string, stage: string) {
    try { const data = await act(`/ideas/${id}/stages/${stage}/complete`, { comment: decision }); setReply(data.handoff); await load() }
    catch (e) { setReply(e instanceof Error ? e.message : 'Stage update failed') }
  }

  return <main>
    <header>
      <div className="brand"><span className="brand-cat">CK</span><div><p className="eyebrow">AUTONOMOUS PRODUCT OFFICE</p><h1>CrazyKitYard <i>Studio</i></h1></div></div>
      <div className="header-actions"><div className={`status ${studio?.office_open_hkt ? 'open' : ''}`}><span />{studio?.office_open_hkt ? 'Office open' : 'Off hours'} · {studio?.office_hours || '09:00–12:00 HKT'}</div><button className="icon-btn" onClick={load} aria-label="Refresh"><RefreshCw size={17}/></button></div>
    </header>

    <section className="token-bar"><ShieldCheck size={16}/><span>Owner access</span><input value={token} onChange={e => { setToken(e.target.value); localStorage.setItem('ownerToken', e.target.value) }} type="password" placeholder="Paste STUDIO_OWNER_TOKEN"/><small>Stored only in this browser</small></section>
    {error && <div className="error"><X size={16}/>{error}</div>}

    <div className="layout">
      <section className="office panel">
        <div className="panel-heading"><div><p className="eyebrow">LIVE TEAM</p><h2>The creative floor</h2></div><div className="headcount"><Bot size={15}/>{studio?.agents.length || 7} staff</div></div>
        <div className="office-scene">
          <div className="window"><div className="sky">HKT</div></div><div className="plant">♣</div><div className="coffee-machine"><Coffee size={26}/></div>
          <div className="team-grid">{studio?.agents.map((agent, index) => <button key={agent.id} onClick={() => setSelected(agent.id)} className={`station ${selected === agent.id ? 'selected' : ''}`}>
            <div className={`sprite sprite-${index % 4}`} style={{ '--agent': agent.color } as React.CSSProperties}><span className="hair"/><span className="face"><i/><i/></span><span className="body"/><span className="hands"/></div>
            <div className="laptop"><span>▰</span></div><div className="desk"><span>{agent.activity === 'sleeping' ? 'Z z' : agent.name}</span></div>
            <div className="agent-label"><b>{agent.name}</b><small>{agent.activity}</small></div>
          </button>)}</div>
          <div className="office-sign"><ShieldCheck size={13}/> SAFE · USEFUL · CREATIVE</div>
        </div>
        <div className="provider-ribbon"><div><Cpu size={17}/><b>{studio?.active_provider || 'No provider'}</b><span>active model</span></div>{studio?.providers.map(provider => <div className="quota" key={provider.id}><span>{provider.id}</span><div><i style={{ width: `${provider.quota_used_percent}%` }}/></div><b>{Math.round(100 - provider.quota_used_percent)}%</b></div>)}</div>
      </section>

      <aside className="brief panel"><div className="panel-heading"><div><p className="eyebrow">TEAM MEMBER</p><h2>{chosen?.name || 'Kitty'}</h2></div><span className="online-dot"/></div><div className="role">{chosen?.role}</div><div className="skills">{chosen?.skills.map(skill => <span key={skill}>{skill}</span>)}</div>
        <div className="conversation"><div className="bubble"><Sparkles size={15}/><p>{reply}</p></div></div>
        <div className="quick-actions">{starters.map(item => <button key={item.message} onClick={() => { setSelected(item.id); setMessage(item.message) }}>{item.id}: {item.message.slice(0, 26)}…</button>)}</div>
        <div className="composer"><textarea value={message} onChange={e => setMessage(e.target.value)} placeholder={`Ask ${chosen?.name || 'the team'}…`}/><button onClick={sendChat} disabled={busy || !message.trim()}><Send size={18}/></button></div>
      </aside>

      <section className="ideas panel"><div className="panel-heading"><div><p className="eyebrow">HUMAN APPROVAL GATE</p><h2>Idea pipeline</h2></div><button className="generate-btn" onClick={generateIdea} disabled={busy}><Sparkles size={15}/> Generate safe idea</button></div>
        {(studio?.ideas.length ? studio.ideas : []).map(idea => <article className={`idea-card ${idea.status}`} key={idea.id}><div className="idea-top"><span className="idea-id">{idea.id}</span><span className={`pill ${idea.status}`}>{idea.status.replace('_', ' ')}</span></div><h3>{idea.title}</h3><p>{idea.summary}</p>{idea.review && <div className="score-row"><span>Value {idea.review.scores.user_benefit}%</span><span>Feasibility {idea.review.scores.feasibility}%</span><span>Ethics {idea.review.scores.ethics}%</span><b>{idea.review.average}/100</b></div>}{idea.stages?.length ? <div className="stages">{idea.stages.map(stage => <div key={stage.name} className={stage.status}><span>{stage.position}</span><small>{stage.name.replaceAll('_', ' ')}</small>{stage.status === 'active' && <button onClick={() => completeStage(idea.id, stage.name)} disabled={busy}>Complete</button>}</div>)}</div> : null}{idea.status === 'review_pending' && <div className="decision-row"><button onClick={() => decide(idea.id, true)} className="approve" disabled={busy || Boolean(idea.review?.flags.length)}><Check size={15}/> Approve</button><button onClick={() => decide(idea.id, false)} className="reject" disabled={busy}><X size={15}/> Return</button></div>}</article>)}
        {!studio?.ideas.length && <div className="empty"><Lightbulb size={28}/><h3>The desk is clear</h3><p>Ask Conan or Ling to create an idea, then it will wait here for your approval.</p></div>}
        {studio?.ideas.some(i => i.status === 'review_pending') && <textarea className="decision-note" value={decision} onChange={e => setDecision(e.target.value)} placeholder="Approval or improvement note"/>}
      </section>

      <section className="activity panel"><div className="panel-heading"><div><p className="eyebrow">AUDIT & HANDOFF</p><h2>Office log</h2></div><Bell size={19}/></div><div className="timeline">{studio?.events.slice(0, 8).map(event => <div className="event" key={event.id}><span/><div><b>{event.actor}</b><p>{event.action.replaceAll('_', ' ')}</p><small>{event.entity_id} · {new Date(event.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></div></div>)}</div><div className="safety-note"><ShieldCheck size={18}/><p><b>Guardrails active</b><br/>Owner approval is required. No app is published automatically.</p></div></section>
    </div>
    <footer><span>Privacy-first · Human-led · Ethical by design</span><span><Moon size={13}/> AI staff rest outside 09:00–12:00 HKT</span></footer>
  </main>
}

export default App
