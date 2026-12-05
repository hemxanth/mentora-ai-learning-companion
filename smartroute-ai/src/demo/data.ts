export type Role = 'parent' | 'school' | 'driver'

export interface Bus {
  id: string
  code: string
  route: string
  area: string
  driver: string
  vehicle: string
  plate: string
  students: number
  speedKmh: number
  progress: number
  eta: string
  delayMin: number
  traffic: 'Light' | 'Moderate' | 'Heavy'
  verified: boolean
  docs: 'Valid' | 'Expiring soon'
  license: string
}

export interface Student {
  id: string
  name: string
  grade: string
  stop: string
  busId: string
  pickup: 'pending' | 'confirmed'
  dropoff: 'pending' | 'confirmed'
}

export interface FleetAlert {
  id: string
  tone: 'info' | 'delay' | 'emergency'
  title: string
  detail: string
  at: string
}

export interface DemoMessage {
  id: string
  from: string
  role: string
  body: string
  at: string
}

export interface JourneyStop {
  id: string
  time: string
  label: string
  kind: 'start' | 'pickup' | 'school' | 'dropoff'
}

export const BUSES: Bus[] = [
  {
    id: 'sr-14',
    code: 'SR-14',
    route: 'Indiranagar Loop',
    area: 'Indiranagar · Domlur',
    driver: 'Meera Krishnan',
    vehicle: 'Force Traveller 18',
    plate: 'KA 03 EM 4418',
    students: 28,
    speedKmh: 32,
    progress: 64,
    eta: '08:25 AM',
    delayMin: 0,
    traffic: 'Moderate',
    verified: true,
    docs: 'Valid',
    license: 'DL-DEMO-18821',
  },
  {
    id: 'sr-07',
    code: 'SR-07',
    route: 'Whitefield Express',
    area: 'Whitefield · Marathahalli',
    driver: 'Arjun Rao',
    vehicle: 'Tata Starbus 32',
    plate: 'KA 53 N 2207',
    students: 34,
    speedKmh: 18,
    progress: 41,
    eta: '08:36 AM',
    delayMin: 6,
    traffic: 'Heavy',
    verified: true,
    docs: 'Valid',
    license: 'DL-DEMO-17402',
  },
  {
    id: 'sr-22',
    code: 'SR-22',
    route: 'Jayanagar Circuit',
    area: 'Jayanagar · JP Nagar',
    driver: 'Fatima Sheikh',
    vehicle: 'BharatBenz 24',
    plate: 'KA 05 MQ 1190',
    students: 31,
    speedKmh: 36,
    progress: 78,
    eta: '08:18 AM',
    delayMin: 0,
    traffic: 'Light',
    verified: true,
    docs: 'Expiring soon',
    license: 'DL-DEMO-19044',
  },
]

export const STUDENTS: Student[] = [
  {
    id: 'stu-ananya',
    name: 'Ananya Sharma',
    grade: 'Grade 4',
    stop: '100ft Road, Indiranagar',
    busId: 'sr-14',
    pickup: 'pending',
    dropoff: 'pending',
  },
  {
    id: 'stu-kabir',
    name: 'Kabir Mehta',
    grade: 'Grade 7',
    stop: 'Domlur Inner Circle',
    busId: 'sr-14',
    pickup: 'confirmed',
    dropoff: 'pending',
  },
  {
    id: 'stu-sara',
    name: 'Sara Iyer',
    grade: 'Grade 2',
    stop: 'Jayanagar 4th Block',
    busId: 'sr-22',
    pickup: 'confirmed',
    dropoff: 'pending',
  },
]

export const HISTORY: JourneyStop[] = [
  { id: 'h1', time: '07:42', label: 'Route opened at the depot', kind: 'start' },
  { id: 'h2', time: '07:51', label: 'Kabir Mehta pickup marked on SR-14', kind: 'pickup' },
  { id: 'h3', time: '08:06', label: 'Sample delay cleared near Domlur', kind: 'school' },
  { id: 'h4', time: 'Yesterday', label: 'Ananya Sharma dropped at 100ft Road', kind: 'dropoff' },
]

export const ALERTS: FleetAlert[] = [
  {
    id: 'al-1',
    tone: 'delay',
    title: 'SR-07 is 6 minutes behind',
    detail:
      'Sample traffic model shows heavy flow on the Whitefield Express. Parent notices for this route are queued in the demo only.',
    at: '07:58',
  },
  {
    id: 'al-2',
    tone: 'info',
    title: 'SR-22 insurance file expires this month',
    detail: 'Vehicle documentation is marked expiring soon. This is sample fleet data, not a live compliance record.',
    at: '07:10',
  },
]

export const MESSAGES: DemoMessage[] = [
  {
    id: 'msg-1',
    from: 'Priya Sharma',
    role: 'Parent',
    body: 'Please confirm if the Indiranagar stop order changed this week.',
    at: 'Yesterday',
  },
]

export const ON_TIME_WEEK = [
  { day: 'Mon', value: 94 },
  { day: 'Tue', value: 91 },
  { day: 'Wed', value: 96 },
  { day: 'Thu', value: 88 },
  { day: 'Fri', value: 93 },
  { day: 'Sat', value: 97 },
]

export const ROUTE_OPTIONS = [
  {
    id: 'opt-a',
    name: 'Current loop',
    minutes: 38,
    km: 11.4,
    note: 'Balanced stop order used in today’s sample.',
  },
  {
    id: 'opt-b',
    name: 'AI sample · avoid Old Madras Road',
    minutes: 34,
    km: 12.1,
    note: 'Sample recommendation. Slightly longer distance, lower predicted delay.',
  },
  {
    id: 'opt-c',
    name: 'AI sample · fewer left turns',
    minutes: 36,
    km: 11.8,
    note: 'Sample recommendation for a calmer approach to the school gate.',
  },
]

export const FEATURES = [
  {
    title: 'Real-time GPS tracking',
    copy: 'Follow the assigned bus, stop by stop, from the moment the route opens.',
    icon: 'radio',
  },
  {
    title: 'AI route optimization',
    copy: 'Compare distance and sample traffic so schools can pick a calmer path.',
    icon: 'route',
  },
  {
    title: 'Smart ETA prediction',
    copy: 'Arrival windows update from the sample route model, not a hidden guess.',
    icon: 'clock',
  },
  {
    title: 'Student pickup verification',
    copy: 'Drivers confirm who boarded. Parents see that confirmation in the same demo.',
    icon: 'shield',
  },
  {
    title: 'Driver verification',
    copy: 'Every bus shows the assigned driver, vehicle, and document status.',
    icon: 'badge',
  },
  {
    title: 'Automated notifications',
    copy: 'Delays, pickups, and drop-offs become clear notices instead of phone chains.',
    icon: 'bell',
  },
  {
    title: 'Emergency alerts',
    copy: 'A visible escalation path for the demo. It does not contact emergency services.',
    icon: 'alert',
  },
  {
    title: 'Fleet management',
    copy: 'Schools see buses, attendance, documents, and the morning’s exceptions together.',
    icon: 'fleet',
  },
] as const

export const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: '₹9,000',
    cadence: '/ month',
    audience: 'Small schools',
    points: ['Up to 4 buses', 'Parent tracking demo', 'Pickup confirmations', 'Email-style notices'],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: '₹24,000',
    cadence: '/ month',
    audience: 'Growing schools',
    points: ['Up to 15 buses', 'Route comparisons', 'Fleet dashboard', 'Driver mobile flow', 'Document reminders'],
    featured: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 'Custom',
    cadence: '',
    audience: 'School networks',
    points: ['Multiple campuses', 'Shared transport office', 'Priority onboarding', 'Integration planning'],
  },
] as const
