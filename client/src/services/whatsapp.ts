function encodeTel(tel: string): string {
  return tel.replace(/[\s\-\+\(\)]/g, '')
}

function mapsLink(lat: number, lng: number): string {
  return `https://maps.google.com/maps?q=${lat},${lng}`
}

function liveTrackingLink(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
}

function isMobileDevice(): boolean {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
}

export function sendWhatsApp(
  phone: string,
  message: string
): void {
  const encoded = encodeURIComponent(message)
  const cleaned = encodeTel(phone)
  const waUrl = `https://wa.me/${cleaned}?text=${encoded}`
  const appUrl = `whatsapp://send?phone=${cleaned}&text=${encoded}`

  if (isMobileDevice()) {
    const link = document.createElement('a')
    link.href = appUrl
    link.click()
  } else {
    window.open(waUrl, '_blank', 'noopener,noreferrer')
  }
}

export function formatSosMessage(
  userName: string,
  lat: number,
  lng: number,
  accuracy: number | null
): string {
  const loc = mapsLink(lat, lng)
  const live = liveTrackingLink(lat, lng)
  const time = new Date().toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Africa/Nairobi',
  })
  const date = new Date().toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  return [
    `MLINZI WANGU SOS ALERT`,
    ``,
    `${userName} has triggered an emergency alert.`,
    ``,
    `Location: ${loc}`,
    accuracy ? `Accuracy: ±${Math.round(accuracy)}m` : '',
    ` Time: ${time}, ${date}`,
    ``,
    `Live tracking: ${live}`,
    ``,
    `Please check on ${userName} immediately.`,
    `Reply to this message if you can reach them.`,
  ]
    .filter(Boolean)
    .join('\n')
}

export function formatFollowedMessage(
  userName: string,
  lat: number,
  lng: number,
  direction: string
): string {
  const loc = mapsLink(lat, lng)
  const live = liveTrackingLink(lat, lng)
  const time = new Date().toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Africa/Nairobi',
  })

  return [
    `I'M BEING FOLLOWED — MLINZI WANGU`,
    ``,
    `${userName} has activated Followed Mode and is in immediate danger.`,
    ``,
    `Last known location: ${loc}`,
    `Live tracking: ${live}`,
    ` Time: ${time}`,
    direction ? `Direction: ${direction}` : '',
    ``,
    `THIS IS AN EMERGENCY`,
    `This person is being followed and needs help.`,
  ]
    .filter(Boolean)
    .join('\n')
}

export function formatSafeMessage(
  userName: string,
  safeSpaceName: string
): string {
  return [
    `SAFE — MLINZI WANGU`,
    ``,
    `${userName} has reached safety at *${safeSpaceName}*.`,
    ``,
    `Thank you for your concern. The emergency is resolved.`,
    `Resolved at: ${new Date().toLocaleTimeString('en-KE', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Africa/Nairobi',
    })}`,
  ].join('\n')
}

export function openWhatsAppForContact(
  contact: { name: string; phone: string },
  message: string
): void {
  sendWhatsApp(contact.phone, message)
}

export function formatInviteMessage(
  userName: string
): string {
  const appLink = 'https://mlinzi.app/download'
  const time = new Date().toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Africa/Nairobi',
  })

  return [
    `MLINZI WANGU — Invitation from ${userName}`,
    ``,
    `${userName} has added you as their emergency contact on Mlinzi Wangu, a personal safety app.`,
    ``,
    `Download the app: ${appLink}`,
    ``,
    `As their emergency contact, you'll receive:`,
    ` SOS alerts with their live location`,
    ` Real-time journey tracking when they travel`,
    ` Safety confirmations when they arrive`,
    ``,
    `Please join so you can help keep ${userName} safe.`,
    `Invited at: ${time}`,
  ]
    .join('\n')
}

export function formatJourneyTrackingMessage(
  userName: string,
  destName: string,
  trackingUrl: string
): string {
  const time = new Date().toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Africa/Nairobi',
  })

  return [
    ` MLINZI WANGU — Journey Tracking `,
    ``,
    `${userName} is on a trip to ${destName} and has shared live tracking with you.`,
    ``,
    ` Track them live: ${trackingUrl}`,
    ``,
    `You'll be notified when they arrive safely.`,
    ` Started at: ${time}`,
  ]
    .join('\n')
}

export function broadcastToContacts(
  contacts: { name: string; phone: string }[],
  message: string
): void {
  contacts.forEach((contact, index) => {
    setTimeout(() => {
      sendWhatsApp(contact.phone, message)
    }, index * 2000)
  })
}
