import { createServer } from 'http';
import { getAvailableTimeSlots, createBooking } from './google-calendar-adapter.js';

export async function registerRoutes(app) {
  // API Routes for booking system
  
  // Get available time slots for a specific date
  app.get('/api/availability', async (req, res) => {
    try {
      const { date, duration } = req.query;
      
      if (!date || !duration) {
        return res.status(400).json({ 
          error: 'Missing required parameters: date and duration' 
        });
      }
      
      const serviceDuration = parseInt(duration);
      const availableSlots = await getAvailableTimeSlots(date, serviceDuration);
      
      res.json({ availableSlots });
    } catch (error) {
      console.error('Error fetching availability:', error);
      res.status(500).json({ 
        error: 'Failed to fetch availability',
        message: error.message 
      });
    }
  });
  
  // Create a new booking
  app.post('/api/book', async (req, res) => {
    try {
      const { service, date, time, client } = req.body;
      
      // Validate required fields
      if (!service || !date || !time || !client) {
        return res.status(400).json({ 
          error: 'Missing required fields' 
        });
      }
      
      if (!client.name || !client.email || !client.phone) {
        return res.status(400).json({ 
          error: 'Missing required client information' 
        });
      }
      
      // Create booking in Google Calendar
      const event = await createBooking({
        service,
        date,
        time,
        client
      });
      
      res.json({ 
        success: true,
        message: 'Booking confirmed successfully',
        eventId: event.id
      });
    } catch (error) {
      console.error('Error creating booking:', error);
      res.status(500).json({ 
        error: 'Failed to create booking',
        message: error.message 
      });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
