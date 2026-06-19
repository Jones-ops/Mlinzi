export interface SalamaWalker {
  id: string
  firstName: string
  photo?: string
  verified: boolean
  rating: number
  totalWalks: number
  isAvailable: boolean
  currentLat?: number
  currentLng?: number
}

export interface WalkRequest {
  id: string
  requesterName: string
  requesterPhoto?: string
  walkerId?: string
  walkerName?: string
  walkerPhoto?: string
  walkerVerified?: boolean
  walkerRating?: number
  status: 'pending' | 'accepted' | 'completed' | 'expired' | 'cancelled'
  meetingLat: number
  meetingLng: number
  direction: string
  requestedAt: string
  acceptedAt?: string
  completedAt?: string
}

export interface WalkerApplication {
  id: string
  fullName: string
  idNumber: string
  phone: string
  status: 'pending' | 'verified' | 'rejected' | 'suspended'
  rating: number
  totalWalks: number
  vouchedBy: string[]
}
