import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  ALERTS,
  BUSES,
  HISTORY,
  MESSAGES,
  STUDENTS,
  type Bus,
  type DemoMessage,
  type FleetAlert,
  type JourneyStop,
  type Role,
  type Student,
} from './data'

const STORAGE_KEY = 'smartroute-demo-v1'

export interface Session {
  role: Role
  name: string
  email: string
}

interface Persisted {
  session: Session | null
  students: Student[]
  alerts: FleetAlert[]
  messages: DemoMessage[]
  history: JourneyStop[]
  journeyActive: boolean
  deviation: boolean
  pausedBuses: string[]
  appliedRoute: string
}

export interface DemoStore extends Persisted {
  buses: Bus[]
  login: (session: Session) => void
  logout: () => void
  addStudent: (student: Omit<Student, 'id' | 'pickup' | 'dropoff'>) => void
  assignBus: (studentId: string, busId: string) => void
  setPickup: (studentId: string, value: Student['pickup']) => void
  setDropoff: (studentId: string, value: Student['dropoff']) => void
  setJourney: (active: boolean) => void
  setDeviation: (on: boolean) => void
  toggleBus: (busId: string) => void
  setAppliedRoute: (name: string) => void
  addMessage: (message: Omit<DemoMessage, 'id' | 'at'>) => void
  addAlert: (alert: Omit<FleetAlert, 'id' | 'at'>) => void
  reset: () => void
}

const DemoContext = createContext<DemoStore | null>(null)

function seed(): Persisted {
  return {
    session: null,
    students: STUDENTS,
    alerts: ALERTS,
    messages: MESSAGES,
    history: HISTORY,
    journeyActive: false,
    deviation: false,
    pausedBuses: [],
    appliedRoute: 'Current loop',
  }
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return seed()
    const parsed = JSON.parse(raw) as Persisted
    if (!Array.isArray(parsed.students) || !Array.isArray(parsed.alerts)) return seed()
    return { ...seed(), ...parsed }
  } catch {
    return seed()
  }
}

function stamp() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(load)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  const store = useMemo<DemoStore>(() => {
    const patch = (partial: Partial<Persisted>) =>
      setState(current => ({ ...current, ...partial }))

    return {
      ...state,
      buses: BUSES,
      login: session => patch({ session }),
      logout: () => patch({ session: null, journeyActive: false, deviation: false }),
      addStudent: student =>
        patch({
          students: [
            {
              ...student,
              id: `stu-${crypto.randomUUID().slice(0, 8)}`,
              pickup: 'pending',
              dropoff: 'pending',
            },
            ...state.students,
          ],
        }),
      assignBus: (studentId, busId) =>
        patch({
          students: state.students.map(student =>
            student.id === studentId ? { ...student, busId } : student,
          ),
        }),
      setPickup: (studentId, value) => {
        const student = state.students.find(item => item.id === studentId)
        patch({
          students: state.students.map(item =>
            item.id === studentId ? { ...item, pickup: value, dropoff: value === 'pending' ? 'pending' : item.dropoff } : item,
          ),
          history: student
            ? [
                {
                  id: crypto.randomUUID(),
                  time: stamp(),
                  label: `${student.name} pickup ${value === 'confirmed' ? 'confirmed' : 'cleared'} on ${student.busId.toUpperCase()}`,
                  kind: 'pickup',
                },
                ...state.history,
              ]
            : state.history,
        })
      },
      setDropoff: (studentId, value) => {
        const student = state.students.find(item => item.id === studentId)
        patch({
          students: state.students.map(item =>
            item.id === studentId ? { ...item, dropoff: value } : item,
          ),
          history: student
            ? [
                {
                  id: crypto.randomUUID(),
                  time: stamp(),
                  label: `${student.name} drop-off ${value === 'confirmed' ? 'confirmed' : 'cleared'}`,
                  kind: 'dropoff',
                },
                ...state.history,
              ]
            : state.history,
        })
      },
      setJourney: active =>
        patch({
          journeyActive: active,
          deviation: active ? state.deviation : false,
          history: [
            {
              id: crypto.randomUUID(),
              time: stamp(),
              label: active ? 'Driver started the SR-14 journey' : 'Driver ended the SR-14 journey',
              kind: 'start',
            },
            ...state.history,
          ],
        }),
      setDeviation: on => {
        patch({
          deviation: on,
          alerts: on
            ? [
                {
                  id: crypto.randomUUID(),
                  tone: 'delay',
                  title: 'Sample route deviation on SR-14',
                  detail:
                    'The driver triggered a demonstration deviation. No live GPS feed detected this, and no parents were contacted.',
                  at: stamp(),
                },
                ...state.alerts,
              ]
            : state.alerts,
        })
      },
      toggleBus: busId =>
        patch({
          pausedBuses: state.pausedBuses.includes(busId)
            ? state.pausedBuses.filter(id => id !== busId)
            : [...state.pausedBuses, busId],
        }),
      setAppliedRoute: name => patch({ appliedRoute: name }),
      addMessage: message =>
        patch({
          messages: [
            { ...message, id: crypto.randomUUID(), at: stamp() },
            ...state.messages,
          ],
        }),
      addAlert: alert =>
        patch({
          alerts: [{ ...alert, id: crypto.randomUUID(), at: stamp() }, ...state.alerts],
        }),
      reset: () => {
        localStorage.removeItem(STORAGE_KEY)
        setState(seed())
      },
    }
  }, [state])

  return <DemoContext.Provider value={store}>{children}</DemoContext.Provider>
}

export function useDemo() {
  const store = useContext(DemoContext)
  if (!store) throw new Error('useDemo must be used within DemoProvider')
  return store
}
