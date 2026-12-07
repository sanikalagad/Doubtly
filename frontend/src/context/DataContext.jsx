import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext.jsx'

const DataContext = createContext(null)
const KEY = 'doubtly_data'

const seed = {
  doubts: [
    {
      id: 'd1',
      title: 'How do I solve quadratic equations by factoring?',
      body: 'I understand the formula, but I get stuck when factoring expressions like x² - 5x + 6 = 0. Can someone explain the steps simply?',
      subject: 'Mathematics',
      tags: ['algebra', 'equations'],
      authorId: 'u1',
      createdAt: '2026-12-01T10:00:00.000Z',
      image: '',
      views: 24,
      bestAnswerId: 'a1',
    },
    {
      id: 'd2',
      title: 'What is the difference between mitosis and meiosis?',
      body: 'Both are types of cell division but I keep mixing up where they happen and what they produce. A simple comparison would help.',
      subject: 'Biology',
      tags: ['cells', 'exam'],
      authorId: 'u3',
      createdAt: '2026-12-02T09:30:00.000Z',
      image: '',
      views: 18,
      bestAnswerId: null,
    },
    {
      id: 'd3',
      title: 'Why does my JavaScript map() return undefined?',
      body: 'I used map() on an array but the new array has undefined values. I think I forgot something basic.',
      subject: 'Computer Science',
      tags: ['javascript', 'arrays'],
      authorId: 'u2',
      createdAt: '2026-12-03T14:15:00.000Z',
      image: '',
      views: 31,
      bestAnswerId: null,
    },
  ],
  answers: [
    {
      id: 'a1',
      doubtId: 'd1',
      authorId: 'u2',
      body: 'Find two numbers that multiply to 6 and add to -5. Those are -2 and -3. So x² - 5x + 6 = (x - 2)(x - 3) = 0, which gives x = 2 or x = 3.',
      createdAt: '2026-12-01T10:20:00.000Z',
      likes: ['u1', 'u3'],
    },
    {
      id: 'a2',
      doubtId: 'd1',
      authorId: 'u3',
      body: 'A quick tip: always list factor pairs of the last number first. For 6: (1,6) and (2,3). Then check which pair gives the middle term.',
      createdAt: '2026-12-01T11:00:00.000Z',
      likes: ['u1'],
    },
    {
      id: 'a3',
      doubtId: 'd3',
      authorId: 'u1',
      body: 'map() needs a return value. If you use curly braces, write `return`. Example: arr.map(x => { return x * 2 }) or just arr.map(x => x * 2).',
      createdAt: '2026-12-03T14:40:00.000Z',
      likes: ['u2'],
    },
  ],
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) { localStorage.setItem(KEY, JSON.stringify(seed)); return seed }
    return JSON.parse(raw)
  } catch {
    return seed
  }
}

export function DataProvider({ children }) {
  const { user, addPoints, getUserById } = useAuth()
  const [data, setData] = useState(load)

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(data)) }, [data])

  const api = useMemo(() => ({
    doubts: data.doubts,
    answers: data.answers,
    getDoubt: (id) => data.doubts.find((d) => d.id === id),
    getAnswersForDoubt: (doubtId) => data.answers.filter((a) => a.doubtId === doubtId).sort((a, b) => {
      const doubt = data.doubts.find((d) => d.id === doubtId)
      if (doubt?.bestAnswerId === a.id) return -1
      if (doubt?.bestAnswerId === b.id) return 1
      return (b.likes?.length || 0) - (a.likes?.length || 0)
    }),
    addDoubt: ({ title, body, subject, tags, image, attachment }) => {
      if (!user) throw new Error('Please sign in to ask a doubt.')
      const doubt = {
        id: `d${Date.now()}`,
        title, body, subject, tags,
        authorId: user.id,
        createdAt: new Date().toISOString(),
        image: image || '',
        attachment: attachment || null, // {type:'image'|'video'|'pdf', name, url}
        views: 0,
        bestAnswerId: null,
      }
      setData((prev) => ({ ...prev, doubts: [doubt, ...prev.doubts] }))
      return doubt
    },
    addAnswer: ({ doubtId, body }) => {
      if (!user) throw new Error('Please sign in to answer.')
      const answer = { id: `a${Date.now()}`, doubtId, authorId: user.id, body, createdAt: new Date().toISOString(), likes: [] }
      setData((prev) => ({ ...prev, answers: [...prev.answers, answer] }))
      addPoints(user.id, 2)
      return answer
    },
    toggleLike: (answerId) => {
      if (!user) throw new Error('Please sign in to like answers.')
      setData((prev) => ({
        ...prev,
        answers: prev.answers.map((a) => {
          if (a.id !== answerId) return a
          const likes = a.likes || []
          const has = likes.includes(user.id)
          return { ...a, likes: has ? likes.filter((id) => id !== user.id) : [...likes, user.id] }
        }),
      }))
    },
    markBestAnswer: (doubtId, answerId) => {
      if (!user) throw new Error('Please sign in.')
      const doubt = data.doubts.find((d) => d.id === doubtId)
      if (!doubt) return
      if (doubt.authorId !== user.id) throw new Error('Only the person who asked can pick the best answer.')
      const previousBest = doubt.bestAnswerId
      setData((prev) => ({
        ...prev,
        doubts: prev.doubts.map((d) => d.id === doubtId ? { ...d, bestAnswerId: d.bestAnswerId === answerId ? null : answerId } : d),
      }))
      if (previousBest !== answerId) {
        const answer = data.answers.find((a) => a.id === answerId)
        if (answer) addPoints(answer.authorId, 5)
      }
    },
    incrementViews: (doubtId) => {
      setData((prev) => ({ ...prev, doubts: prev.doubts.map((d) => d.id === doubtId ? { ...d, views: (d.views || 0) + 1 } : d) }))
    },
    getAnswersByUser: (userId) => data.answers.filter((a) => a.authorId === userId),
    getDoubtsByUser: (userId) => data.doubts.filter((d) => d.authorId === userId),
    getUserById,
  }), [data, user, addPoints, getUserById])

  return <DataContext.Provider value={api}>{children}</DataContext.Provider>
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within DataProvider')
  return ctx
}
