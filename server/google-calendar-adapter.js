import { google } from 'googleapis';

// Detecta se está em ambiente Replit ou Vercel/Produção
const isReplit = !!process.env.REPL_IDENTITY || !!process.env.REPLIT_CONNECTORS_HOSTNAME;
const isVercel = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';

let connectionSettings;

async function getAccessTokenReplit() {
  if (connectionSettings && connectionSettings.settings.expires_at && new Date(connectionSettings.settings.expires_at).getTime() > Date.now()) {
    return connectionSettings.settings.access_token;
  }
  
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=google-calendar',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  const accessToken = connectionSettings?.settings?.access_token || connectionSettings.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) {
    throw new Error('Google Calendar not connected');
  }
  return accessToken;
}

async function getGoogleCalendarClientReplit() {
  const accessToken = await getAccessTokenReplit();

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({
    access_token: accessToken
  });

  return google.calendar({ version: 'v3', auth: oauth2Client });
}

async function getGoogleCalendarClientVercel() {
  const credentials = {
    client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n')
  };

  if (!credentials.client_email || !credentials.private_key) {
    throw new Error('Google Calendar credentials not configured. Please set GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY in environment variables.');
  }

  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/calendar']
  });

  const authClient = await auth.getClient();
  return google.calendar({ version: 'v3', auth: authClient });
}

// Exporta o cliente apropriado baseado no ambiente
export async function getGoogleCalendarClient() {
  if (isReplit) {
    console.log('🔧 Using Replit Google Calendar integration');
    return getGoogleCalendarClientReplit();
  } else if (isVercel || process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL) {
    console.log('🚀 Using Vercel/Production Google Calendar integration');
    return getGoogleCalendarClientVercel();
  } else {
    throw new Error('No Google Calendar integration configured. Running in Replit? Make sure to connect Google Calendar integration. Running in Vercel? Set environment variables.');
  }
}

// Configuração de horários de funcionamento
const WORKING_HOURS = {
  monday: null, // Fechado
  tuesday: { start: '09:00', end: '19:00' },
  wednesday: { start: '09:00', end: '19:00' },
  thursday: { start: '09:00', end: '19:00' },
  friday: { start: '09:00', end: '19:00' },
  saturday: { start: '09:00', end: '17:00' },
  sunday: null // Fechado
};

const CALENDAR_ID = process.env.GOOGLE_CALENDAR_ID || 'primary';

export async function getAvailableTimeSlots(date, serviceDuration) {
  const calendar = await getGoogleCalendarClient();
  
  const selectedDate = new Date(date);
  const dayOfWeek = selectedDate.toLocaleDateString('en-US', { weekday: 'lowercase' });
  
  const hours = WORKING_HOURS[dayOfWeek];
  if (!hours) {
    return [];
  }
  
  const startOfDay = new Date(selectedDate);
  startOfDay.setHours(parseInt(hours.start.split(':')[0]), parseInt(hours.start.split(':')[1]), 0, 0);
  
  const endOfDay = new Date(selectedDate);
  endOfDay.setHours(parseInt(hours.end.split(':')[0]), parseInt(hours.end.split(':')[1]), 0, 0);
  
  const response = await calendar.events.list({
    calendarId: CALENDAR_ID,
    timeMin: startOfDay.toISOString(),
    timeMax: endOfDay.toISOString(),
    singleEvents: true,
    orderBy: 'startTime'
  });
  
  const events = response.data.items || [];
  
  const slots = [];
  let currentTime = new Date(startOfDay);
  
  while (currentTime < endOfDay) {
    const slotEnd = new Date(currentTime);
    slotEnd.setMinutes(slotEnd.getMinutes() + serviceDuration);
    
    if (slotEnd > endOfDay) {
      break;
    }
    
    const isAvailable = !events.some(event => {
      if (!event.start?.dateTime || !event.end?.dateTime) return false;
      const eventStart = new Date(event.start.dateTime);
      const eventEnd = new Date(event.end.dateTime);
      
      return (currentTime >= eventStart && currentTime < eventEnd) ||
             (slotEnd > eventStart && slotEnd <= eventEnd) ||
             (currentTime <= eventStart && slotEnd >= eventEnd);
    });
    
    slots.push({
      time: currentTime.toTimeString().substring(0, 5),
      available: isAvailable
    });
    
    currentTime.setMinutes(currentTime.getMinutes() + 30);
  }
  
  return slots;
}

export async function createBooking(bookingData) {
  const calendar = await getGoogleCalendarClient();
  
  const [hours, minutes] = bookingData.time.split(':');
  const startDateTime = new Date(bookingData.date);
  startDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
  
  const endDateTime = new Date(startDateTime);
  endDateTime.setMinutes(endDateTime.getMinutes() + bookingData.service.duration);
  
  const event = {
    summary: `${bookingData.service.name} - ${bookingData.client.name}`,
    description: `Cliente: ${bookingData.client.name}\nTelefone: ${bookingData.client.phone}\nEmail: ${bookingData.client.email}${bookingData.client.notes ? '\n\nObservações: ' + bookingData.client.notes : ''}`,
    start: {
      dateTime: startDateTime.toISOString(),
      timeZone: 'Europe/Lisbon'
    },
    end: {
      dateTime: endDateTime.toISOString(),
      timeZone: 'Europe/Lisbon'
    },
    attendees: [
      { email: bookingData.client.email }
    ],
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'email', minutes: 24 * 60 },
        { method: 'popup', minutes: 60 }
      ]
    },
    colorId: '5'
  };
  
  const response = await calendar.events.insert({
    calendarId: CALENDAR_ID,
    requestBody: event,
    sendUpdates: 'all'
  });
  
  return response.data;
}
