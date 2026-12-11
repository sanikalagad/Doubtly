import { useMemo, useState } from 'react'
import { ArrowLeft, Check, CirclePlus, Compass, Copy, Heart, Home, LogOut, MessageCircle, Play, Search, Send, ThumbsDown, ThumbsUp, Trophy, UserRound, Users, Video } from 'lucide-react'

const fields = ['BSc Computer Science', 'BSc Mathematics', 'MSc Computer Science', 'MSc Mathematics', 'BSc Physics', 'BCom', 'Class 12']

const initialUsers = {
  Aarav: { field: 'BSc Mathematics', points: 128, bio: 'Calculus and linear algebra' },
  Meera: { field: 'BSc Computer Science', points: 96, bio: 'Python, DSA, DBMS' },
  Rohan: { field: 'MSc Mathematics', points: 74, bio: 'Real analysis, probability' },
  Isha: { field: 'MSc Computer Science', points: 61, bio: 'Operating systems, networks' },
  Kabir: { field: 'BSc Physics', points: 35, bio: 'Mechanics and waves' },
}

const initialQuestions = [
  { id: 1, by: 'Meera', topic: 'DSA', text: 'What is the difference between BFS and DFS, and when should I use each?', best: null, answers: [
    { by: 'Rohan', text: 'BFS explores level by level using a queue, so it finds the shortest path in an unweighted graph. DFS goes deep using a stack or recursion, which suits cycle detection and topological sort.', likes: 6, dislikes: 0, mine: 0 },
    { by: 'Isha', text: 'BFS = nearest first, DFS = deepest first. Use BFS for shortest hops, DFS for exploring all possibilities.', likes: 2, dislikes: 1, mine: 0 },
  ]},
  { id: 2, by: 'Aarav', topic: 'Maths', text: 'Why is the determinant of a matrix zero when its rows are linearly dependent?', best: null, answers: [
    { by: 'Meera', text: 'Row operations can turn a dependent row into a zero row without changing the determinant, and a matrix with a zero row has determinant 0.', likes: 3, dislikes: 0, mine: 0 },
  ]},
  { id: 3, by: 'Kabir', topic: 'Physics', text: 'Why does a heavier object not fall faster in a vacuum?', best: null, answers: [] },
]

const initialCommunities = [
  { name: 'DSA Study Circle', messages: ['Meera: Anyone up for a mock test on Sunday?', 'Rohan: Yes, send the link.'], link: 'doubtly.app/join/dsa-9x2k' },
  { name: 'Maths Mondays', messages: ['Aarav: Posted this week’s problem set.'], link: 'doubtly.app/join/maths-4qp1' },
]

const initials = (name) => name[0]?.toUpperCase() || '?'

export default function App() {
  const [me, setMe] = useState(null)
  const [showLanding, setShowLanding] = useState(true)
  const [authMode, setAuthMode] = useState('login')
  const [view, setView] = useState('home')
  const [users, setUsers] = useState(initialUsers)
  const [questions, setQuestions] = useState(initialQuestions)
  const [communities, setCommunities] = useState(initialCommunities)
  const [search, setSearch] = useState('')
  const [profileTab, setProfileTab] = useState('requests')
  const [pendingRequests, setPendingRequests] = useState(['Isha', 'Kabir'])
  const [friends, setFriends] = useState([])
  const [sentRequests, setSentRequests] = useState([])
  const [openCommunity, setOpenCommunity] = useState(null)
  const [toast, setToast] = useState('')

  const say = (message) => {
    setToast(message)
    window.clearTimeout(window.doubtlyToast)
    window.doubtlyToast = window.setTimeout(() => setToast(''), 1800)
  }

  const requireUser = () => {
    if (me?.guest) {
      say('Log in with a name to do this')
      return true
    }
    return false
  }

  const login = (guest) => {
    const nameInput = document.querySelector('#username')
    const fieldInput = document.querySelector('#field')
    const name = nameInput?.value.trim()
    if (!guest && !name) return say('Enter a username to log in')
    const user = guest
      ? { name: 'Guest', guest: true, field: 'Visitor', points: 0, bio: 'Just looking around' }
      : { name, guest: false, field: fieldInput.value, points: 0, bio: 'New on Doubtly' }
    setMe(user)
    if (!guest) setUsers((old) => ({ ...old, [name]: { field: user.field, points: 0, bio: user.bio } }))
    setView('home')
    setShowLanding(false
    )
  }

  const recomputeBest = (question) => {
    const ranked = question.answers.map((answer, index) => ({ answer, index, score: answer.likes - answer.dislikes }))
    ranked.sort((a, b) => b.score - a.score)
    const best = ranked[0]?.score > 0 ? ranked[0].answer.by : null
    return { ...question, best }
  }

  const vote = (questionId, answerIndex, direction) => {
    if (requireUser()) return
    setQuestions((old) => old.map((question) => {
      if (question.id !== questionId) return question
      const answers = question.answers.map((answer, index) => {
        if (index !== answerIndex) return answer
        let likes = answer.likes
        let dislikes = answer.dislikes
        if (answer.mine === 1) likes -= 1
        if (answer.mine === -1) dislikes -= 1
        const next = answer.mine === direction ? 0 : direction
        if (next === 1) likes += 1
        if (next === -1) dislikes += 1
        return { ...answer, likes, dislikes, mine: next }
      })
      return recomputeBest({ ...question, answers })
    }))
  }

  const answerQuestion = (questionId) => {
    if (requireUser()) return
    const input = document.querySelector(`#answer-${questionId}`)
    const text = input?.value.trim()
    if (!text) return say('Write your answer first')
    setQuestions((old) => old.map((question) => question.id === questionId
      ? { ...question, answers: [...question.answers, { by: me.name, text, likes: 0, dislikes: 0, mine: 0 }] }
      : question))
    setMe((old) => ({ ...old, points: old.points + 2 }))
    say('Answer posted: +2 points')
  }

  const postQuestion = () => {
    if (requireUser()) return
    const text = document.querySelector('#question-text')?.value.trim()
    const topic = document.querySelector('#question-topic')?.value.trim() || 'General'
    if (!text) return say('Type your question first')
    setQuestions((old) => [{ id: Date.now(), by: me.name, topic, text, best: null, answers: [] }, ...old])
    setView('home')
    say('Question posted')
  }

  const sendRequest = (name) => {
    if (requireUser()) return
    setSentRequests((old) => [...old, name])
    say(`Request sent to ${name}`)
  }

  const acceptRequest = (name) => {
    setPendingRequests((old) => old.filter((item) => item !== name))
    setFriends((old) => [...old, name])
    say(`You and ${name} are connected`)
  }

  const createCommunity = () => {
    if (requireUser()) return
    const input = document.querySelector('#community-name')
    const name = input?.value.trim()
    if (!name) return say('Name your community first')
    setCommunities((old) => [...old, { name, messages: ['You created this community'], link: `doubtly.app/join/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` }])
    say('Community created')
  }

  const sendMessage = (index) => {
    if (requireUser()) return
    const input = document.querySelector('#community-message')
    const text = input?.value.trim()
    if (!text) return
    setCommunities((old) => old.map((community, i) => i === index ? { ...community, messages: [...community.messages, `You: ${text}`] } : community))
  }

  const QuestionCard = ({ question }) => (
    <article className="card question-card">
      <div className="author-line">
        <div className="avatar small">{initials(question.by)}</div>
        <div><strong>{question.by}</strong> <span className="tag">{question.topic}</span></div>
      </div>
      <h3>{question.text}</h3>
      <div className="muted">{question.answers.length} {question.answers.length === 1 ? 'answer' : 'answers'}</div>
      {question.answers.map((answer, index) => (
        <div className={`answer ${question.best === answer.by ? 'best-answer' : ''}`} key={`${answer.by}-${index}`}>
          {question.best === answer.by && <span className="best-badge"><Check size={14} /> Best answer</span>}
          <div className="muted"><strong>{answer.by}</strong></div>
          <p>{answer.text}</p>
          <div className="vote-row">
            <button className={answer.mine === 1 ? 'vote active-like' : 'vote'} onClick={() => vote(question.id, index, 1)}><ThumbsUp size={15} /> {answer.likes}</button>
            <button className={answer.mine === -1 ? 'vote active-dislike' : 'vote'} onClick={() => vote(question.id, index, -1)}><ThumbsDown size={15} /> {answer.dislikes}</button>
          </div>
        </div>
      ))}
      <div className="answer-form">
        <input id={`answer-${question.id}`} placeholder="Write your answer (+2 points)" />
        <button className="primary" onClick={() => answerQuestion(question.id)}>Answer</button>
      </div>
    </article>
  )

  const PersonCard = ({ name }) => {
    const user = users[name]
    if (!user) return null
    const status = friends.includes(name) ? <span className="muted">Connected</span>
      : sentRequests.includes(name) ? <span className="muted">Requested</span>
      : <button className="primary compact" onClick={() => sendRequest(name)}>Send request</button>
    return <div className="card person-card"><div className="person-main"><div className="avatar">{initials(name)}</div><div><strong>@{name.toLowerCase()}</strong><div className="muted">{user.field} · {user.points} pts</div></div></div>{status}</div>
  }

  const searchResults = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return { people: [], questions: [] }
    return {
      people: Object.keys(users).filter((name) => `${name} ${users[name].field} ${users[name].bio}`.toLowerCase().includes(term)),
      questions: questions.filter((question) => `${question.text} ${question.topic}`.toLowerCase().includes(term)),
    }
  }, [search, users, questions])

  const screens = {
    home: () => <><section className="home-hero"><div><span className="eyebrow">Doubtly community</span><h2>Learning starts with a question.</h2><p>Ask, learn, and grow together with fellow students.</p></div><button className="accent" onClick={() => setView('ask')}><CirclePlus size={18} /> Ask Your Doubt</button></section><div className="feed-heading"><div><h2>Trending Discussions</h2><p className="muted">Discover what students are curious about.</p></div><button className="text-button" onClick={() => setView('search')}>Explore Questions</button></div><div className="topic-pills"><button className="active">All topics</button><button>DSA</button><button>Mathematics</button><button>Physics</button><button>Computer Science</button></div><div className="home-layout"><div className="feed-column">{questions.map((question) => <QuestionCard key={question.id} question={question} />)}</div><aside className="home-sidebar"><section className="card sidebar-card"><h3>Popular topics</h3>{['Data Structures', 'Calculus', 'Physics', 'DBMS'].map((topic, index) => <button className="topic-row" key={topic}><span>{topic}</span><b>{128 - index * 24}</b></button>)}</section><section className="community-sidebar"><span className="eyebrow">Better together</span><h3>Learn Together, Grow Together.</h3><p>Join study circles and share what you know.</p><button className="accent" onClick={() => setView('chat')}>Explore Communities</button></section></aside></div></>,
    ask: () => <section className="card ask-card"><div className="section-heading"><div className="heading-icon"><CirclePlus /></div><div><h2>Ask Your Doubt</h2><p className="muted">Learning starts with a question. Ask the community.</p></div></div><label>Question</label><textarea id="question-text" placeholder="What are you stuck on?" /><label>Topic</label><input id="question-topic" placeholder="For example DSA or Calculus" /><button className="accent wide" onClick={postQuestion}>Post question</button></section>,
    search: () => <><div className="screen-heading"><h2>Explore Questions</h2><p className="muted">Discover what students are curious about.</p></div><div className="search-box"><Search size={19} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search questions or people" /></div>{!search && <div className="empty-search"><Compass size={30} /><p>Try “graph”, “matrix” or “BSc”.</p></div>}<h2 className="screen-title">People</h2>{searchResults.people.map((name) => <PersonCard key={name} name={name} />)}<h2 className="screen-title">Questions</h2>{searchResults.questions.map((question) => <QuestionCard key={question.id} question={question} />)}{search && !searchResults.people.length && !searchResults.questions.length && <p className="muted">No matches found.</p>}</>,
    videos: () => <><div className="screen-heading"><h2>Learn from Short Lectures</h2><p className="muted">Turn difficult concepts into clear understanding.</p></div>{[
      ['Limits in 60 seconds', 'Aarav', 'BSc Mathematics'], ['Binary search, visualised', 'Meera', 'BSc Computer Science'], ['Eigenvalues made simple', 'Rohan', 'MSc Mathematics'], ['Deadlock in 1 minute', 'Isha', 'MSc Computer Science'],
    ].map((video) => <article className="video-card" key={video[0]}><button className="play-button" aria-label={`Play ${video[0]}`}><Play fill="currentColor" size={32} /></button><div><h3>{video[0]}</h3><p>{video[1]} · {video[2]}</p></div></article>)}</>,
    chat: () => openCommunity === null ? <><div className="screen-heading"><h2>Learn Together, Grow Together.</h2><p className="muted">Doubtly – Turning Curiosity Into Knowledge.</p></div>{communities.map((community, index) => <button className="card community-card" key={community.name} onClick={() => setOpenCommunity(index)}><div className="person-main"><div className="avatar"><Users size={18} /></div><div><strong>{community.name}</strong><p className="muted">{community.messages.at(-1)}</p></div></div></button>)}<section className="card create-community"><strong>Create a community</strong><div className="answer-form"><input id="community-name" placeholder="Community name" /><button className="accent" onClick={createCommunity}>Create</button></div></section></> : (() => {
      const community = communities[openCommunity]
      return <><div className="chat-heading"><button className="icon-button" onClick={() => setOpenCommunity(null)}><ArrowLeft /></button><h3>{community.name}</h3><button className="icon-button" onClick={() => { navigator.clipboard?.writeText(`https://${community.link}`); say('Invite link copied') }}><Copy /></button></div><section className="card chat-card">{community.messages.map((message, index) => <div className={`message ${message.startsWith('You') ? 'mine' : ''}`} key={index}>{message}</div>)}</section><div className="answer-form"><input id="community-message" placeholder="Message" /><button className="primary" onClick={() => sendMessage(openCommunity)}><Send size={18} /></button></div></>
    })(),
    profile: () => <><div className="screen-heading"><h2>Your Learning Profile</h2><p className="muted">Track your community, points, and connections.</p></div><section className="card profile-card"><div className="avatar large">{initials(me.name)}</div><div><h2>@{me.name.toLowerCase()}</h2><p className="muted">{me.field}</p><p className="muted">{me.bio}</p><span className="points-badge">{me.points} points</span></div></section><div className="tabs"><button className={profileTab === 'requests' ? 'active' : ''} onClick={() => setProfileTab('requests')}>Requests</button><button className={profileTab === 'leaderboard' ? 'active' : ''} onClick={() => setProfileTab('leaderboard')}>Leaderboard</button><button className={profileTab === 'people' ? 'active' : ''} onClick={() => setProfileTab('people')}>People</button></div>{profileTab === 'requests' && (pendingRequests.length ? pendingRequests.map((name) => <div className="card request-row" key={name}><div className="person-main"><div className="avatar small">{initials(name)}</div><div><strong>{name}</strong><div className="muted">{users[name].field}</div></div></div><div className="request-actions"><button className="primary compact" onClick={() => acceptRequest(name)}>Accept</button><button className="compact" onClick={() => setPendingRequests((old) => old.filter((item) => item !== name))}>Decline</button></div></div>) : <p className="muted">No pending requests.</p>)}{profileTab === 'leaderboard' && Object.entries(users).sort((a, b) => b[1].points - a[1].points).map(([name, user], index) => <div className="card leaderboard-row" key={name}><div className="person-main"><b className="rank">{index + 1}</b><div className="avatar small">{initials(name)}</div><div><strong>{name}</strong><div className="muted">{user.field}</div></div></div><span className="points-badge">{user.points}</span></div>)}{profileTab === 'people' && Object.keys(users).filter((name) => name !== me.name).map((name) => <PersonCard key={name} name={name} />)}<button className="logout" onClick={() => { setMe(null); setView('home'); setShowLanding(true) }}><LogOut size={17} /> Log out</button></>,
  }

  if (!me && showLanding) {
    return <main className="landing-page"><header className="landing-header"><div className="brand"><span>Doubt</span><b>ly</b></div><button className="guest-button landing-login" onClick={() => setShowLanding(false)}>Log in</button></header><section className="hero"><div className="hero-copy"><span className="eyebrow">A community for curious students</span><h1>Learning Starts With a Question.</h1><p>Learning becomes easier when we learn together.</p><p>Ask questions, share knowledge, connect with fellow students, and discover new ways to understand difficult concepts.</p><div className="hero-actions"><button className="accent" onClick={() => setShowLanding(false)}>Ask Your Doubt</button><button className="primary" onClick={() => login(true)}>Explore Questions</button></div></div><div className="hero-art"><div className="floating-card"><span className="floating-topic">Trending</span><strong>Why is BFS useful?</strong><div className="mini-avatars"><span>M</span><span>R</span><span>I</span></div></div><div className="question-bubble">?</div></div></section><section className="trending-section"><div className="section-heading centered"><div><h2>Trending Discussions</h2><p className="muted">Discover what students are curious about.</p></div></div><div className="trending-grid">{initialQuestions.slice(0, 3).map((question) => <article className="card trending-card" key={question.id}><span className="tag">{question.topic}</span><h3>{question.text}</h3><div className="trending-meta"><div className="avatar small">{initials(question.by)}</div><span><strong>{question.by}</strong><small>{question.answers.length} answers</small></span></div></article>)}</div></section><section className="community-section"><div><span className="eyebrow">Better together</span><h2>Learn Together, Grow Together.</h2><p>Join study circles, share solutions, and build knowledge with your community.</p></div><button className="accent" onClick={() => login(true)}>Join the Community</button></section><footer className="landing-footer">Doubtly – Turning Curiosity Into Knowledge.</footer>{toast && <div className="toast">{toast}</div>}</main>
  }

  if (!me) {
    return <main className="auth-page"><section className="auth-shell"><div className="auth-story"><button className="brand auth-brand" onClick={() => setShowLanding(true)}><span>Doubt</span><b>ly</b></button><div><span className="eyebrow">Learn better together</span><h1>Every doubt is the beginning of understanding.</h1><p>Ask, answer, discuss, and grow with a community of curious students.</p></div><div className="auth-quote"><div className="mini-avatars"><span>M</span><span>R</span><span>I</span></div><p><strong>1,200+ students</strong><br /><span>are learning together</span></p></div></div><section className="login-card auth-card"><div className="auth-tabs"><button className={authMode === 'login' ? 'active' : ''} onClick={() => setAuthMode('login')}>Log in</button><button className={authMode === 'register' ? 'active' : ''} onClick={() => setAuthMode('register')}>Create account</button></div><h2>{authMode === 'login' ? 'Welcome back' : 'Join Doubtly'}</h2><p className="login-copy">{authMode === 'login' ? 'Continue your learning journey.' : 'Create a profile and start solving doubts.'}</p>{authMode === 'register' && <><label htmlFor="full-name">Full name</label><input id="full-name" placeholder="Your name" /></>}<label htmlFor="username">Username</label><input id="username" placeholder="for example sanika" /><label htmlFor="field">Your field</label><select id="field">{fields.map((field) => <option key={field}>{field}</option>)}</select><button className="primary login-button" onClick={() => login(false)}>{authMode === 'login' ? 'Log in' : 'Create account'}</button><button className="guest-button" onClick={() => login(true)}>Continue as guest</button><p className="muted login-note">Guests can read questions. Log in to ask, answer and connect.</p></section></section></main>
  }

  const nav = [
    ['home', <Home />, 'Home'], ['search', <Search />, 'Search'], ['ask', <CirclePlus />, 'Ask'], ['videos', <Video />, 'Videos'], ['chat', <MessageCircle />, 'Chats'],
  ]

  return <><main className="app-shell"><header className="topbar"><button className="brand-button" onClick={() => setView('home')}><span>Doubt</span><b>ly</b></button><div className="top-actions"><span className="points-badge">{me.points} pts</span><button className="avatar profile-button" onClick={() => setView('profile')} aria-label="Open profile"><UserRound size={19} /></button></div></header><div className="screen">{screens[view]?.()}</div></main><nav className="bottom-nav"><div>{nav.map(([key, icon, label]) => <button className={`${view === key ? 'active' : ''} ${key === 'ask' ? 'ask-nav' : ''}`} key={key} onClick={() => { setView(key); setOpenCommunity(null) }}>{icon}<span>{label}</span></button>)}</div></nav>{toast && <div className="toast">{toast}</div>}</>
}
