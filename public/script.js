// ============================================
// NILTON BARBER - JavaScript Functionality
// ============================================

// ===== GLOBAL STATE =====
const state = {
    currentStep: 1,
    currentSlide: 0,
    totalSlides: 6,
    selectedService: null,
    selectedDate: null,
    selectedTime: null,
    bookingData: {}
};

// ===== NAVBAR SCROLL EFFECT =====
window.addEventListener('scroll', () => {
    const navbar = document.getElementById('navbar');
    if (window.scrollY > 100) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
});

// ===== MOBILE MENU TOGGLE =====
const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
const navMenu = document.querySelector('.nav-menu');

if (mobileMenuToggle) {
    mobileMenuToggle.addEventListener('click', () => {
        navMenu.classList.toggle('active');
        mobileMenuToggle.classList.toggle('active');
    });

    // Close menu when clicking on a link
    document.querySelectorAll('.nav-menu a').forEach(link => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('active');
            mobileMenuToggle.classList.remove('active');
        });
    });
}

// ===== PARALLAX EFFECT FOR HERO =====
window.addEventListener('scroll', () => {
    const heroBackground = document.querySelector('.hero-background');
    if (heroBackground) {
        const scrolled = window.pageYOffset;
        heroBackground.style.transform = `translateY(${scrolled * 0.5}px)`;
    }
});

// ===== GALLERY CAROUSEL =====
function initCarousel() {
    const track = document.querySelector('.carousel-track');
    const prevBtn = document.querySelector('.carousel-btn.prev');
    const nextBtn = document.querySelector('.carousel-btn.next');
    const dotsContainer = document.querySelector('.carousel-dots');

    if (!track) return;

    // Create dots
    for (let i = 0; i < state.totalSlides; i++) {
        const dot = document.createElement('div');
        dot.classList.add('carousel-dot');
        if (i === 0) dot.classList.add('active');
        dot.addEventListener('click', () => goToSlide(i));
        dotsContainer.appendChild(dot);
    }

    function updateCarousel() {
        const slideWidth = track.offsetWidth;
        track.style.transform = `translateX(-${state.currentSlide * slideWidth}px)`;

        // Update dots
        document.querySelectorAll('.carousel-dot').forEach((dot, index) => {
            dot.classList.toggle('active', index === state.currentSlide);
        });
    }

    function nextSlide() {
        state.currentSlide = (state.currentSlide + 1) % state.totalSlides;
        updateCarousel();
    }

    function prevSlide() {
        state.currentSlide = (state.currentSlide - 1 + state.totalSlides) % state.totalSlides;
        updateCarousel();
    }

    function goToSlide(index) {
        state.currentSlide = index;
        updateCarousel();
    }

    if (prevBtn) prevBtn.addEventListener('click', prevSlide);
    if (nextBtn) nextBtn.addEventListener('click', nextSlide);

    // Auto-play carousel
    setInterval(nextSlide, 5000);

    // Update carousel on window resize
    window.addEventListener('resize', updateCarousel);
}

// ===== SERVICE SELECTION HELPER =====
function selectService(serviceId, serviceName, price, duration) {
    // Scroll to booking section
    document.getElementById('booking').scrollIntoView({ behavior: 'smooth' });

    // Wait for scroll, then select the service
    setTimeout(() => {
        const serviceRadio = document.getElementById(`service-${serviceId}`);
        if (serviceRadio) {
            serviceRadio.checked = true;
            state.selectedService = {
                id: serviceId,
                name: serviceName,
                price: price,
                duration: duration
            };
        }
    }, 500);
}

// ===== BOOKING FORM - STEP NAVIGATION =====
function nextStep(currentStepNum) {
    // Validate current step
    if (!validateStep(currentStepNum)) {
        return;
    }

    // Update step
    const currentStep = document.querySelector(`.form-step[data-step="${currentStepNum}"]`);
    const nextStepNum = currentStepNum + 1;
    const nextStep = document.querySelector(`.form-step[data-step="${nextStepNum}"]`);

    if (currentStep && nextStep) {
        currentStep.classList.remove('active');
        nextStep.classList.add('active');

        // Update step indicators
        updateStepIndicators(nextStepNum);

        // Special handling for step transitions
        if (nextStepNum === 4) {
            updateBookingSummary();
        }

        // Scroll to top of form
        document.querySelector('.booking-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function prevStep(currentStepNum) {
    const currentStep = document.querySelector(`.form-step[data-step="${currentStepNum}"]`);
    const prevStepNum = currentStepNum - 1;
    const prevStep = document.querySelector(`.form-step[data-step="${prevStepNum}"]`);

    if (currentStep && prevStep) {
        currentStep.classList.remove('active');
        prevStep.classList.add('active');
        updateStepIndicators(prevStepNum);

        // Scroll to top of form
        document.querySelector('.booking-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function updateStepIndicators(activeStepNum) {
    document.querySelectorAll('.step').forEach(step => {
        const stepNum = parseInt(step.getAttribute('data-step'));
        step.classList.toggle('active', stepNum === activeStepNum);
    });
}

// ===== BOOKING FORM - VALIDATION =====
function validateStep(stepNum) {
    if (stepNum === 1) {
        // Validate service selection
        const selectedService = document.querySelector('input[name="service"]:checked');
        if (!selectedService) {
            alert('Por favor, selecione um serviço.');
            return false;
        }
        // Store selected service data
        const serviceData = getServiceData(selectedService.value);
        state.selectedService = serviceData;
        return true;
    }

    if (stepNum === 2) {
        // Validate date and time selection
        const date = document.getElementById('booking-date').value;
        const selectedTime = document.querySelector('.time-slot.selected');

        if (!date) {
            alert('Por favor, selecione uma data.');
            return false;
        }

        if (!selectedTime) {
            alert('Por favor, selecione um horário.');
            return false;
        }

        state.selectedDate = date;
        state.selectedTime = selectedTime.textContent;
        return true;
    }

    if (stepNum === 3) {
        // Validate personal information
        const name = document.getElementById('client-name').value.trim();
        const email = document.getElementById('client-email').value.trim();
        const phone = document.getElementById('client-phone').value.trim();

        if (!name) {
            alert('Por favor, informe seu nome.');
            return false;
        }

        if (!email || !isValidEmail(email)) {
            alert('Por favor, informe um email válido.');
            return false;
        }

        if (!phone) {
            alert('Por favor, informe seu telefone.');
            return false;
        }

        state.bookingData.name = name;
        state.bookingData.email = email;
        state.bookingData.phone = phone;
        state.bookingData.notes = document.getElementById('client-notes').value.trim();

        return true;
    }

    return true;
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function getServiceData(serviceId) {
    const services = {
        'classic-fade': { id: 'classic-fade', name: 'Classic Fade', price: '€25', duration: 45 },
        'undercut': { id: 'undercut', name: 'Undercut', price: '€28', duration: 50 },
        'pompadour': { id: 'pompadour', name: 'Pompadour', price: '€30', duration: 55 },
        'crew-cut': { id: 'crew-cut', name: 'Crew Cut', price: '€22', duration: 35 },
        'barba-modelada': { id: 'barba-modelada', name: 'Barba Modelada', price: '€20', duration: 30 },
        'combo-completo': { id: 'combo-completo', name: 'Combo Completo', price: '€40', duration: 75 }
    };
    return services[serviceId];
}

// ===== DATE & TIME SELECTION =====
function initDateTimePicker() {
    const dateInput = document.getElementById('booking-date');
    if (!dateInput) return;

    // Set minimum date to today
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    dateInput.min = tomorrow.toISOString().split('T')[0];

    // Set maximum date to 3 months from now
    const maxDate = new Date(today);
    maxDate.setMonth(maxDate.getMonth() + 3);
    dateInput.max = maxDate.toISOString().split('T')[0];

    // Listen for date changes
    dateInput.addEventListener('change', async function() {
        const selectedDate = this.value;
        if (selectedDate) {
            await loadAvailableTimeSlots(selectedDate);
        }
    });
}

async function loadAvailableTimeSlots(date) {
    const timeSlotsContainer = document.getElementById('timeSlots');
    if (!timeSlotsContainer) return;

    // Show loading message
    timeSlotsContainer.innerHTML = '<p class="loading-message">Carregando horários disponíveis...</p>';

    try {
        // Get the selected service duration
        const serviceDuration = state.selectedService ? state.selectedService.duration : 45;

        // Call API to get available slots
        const response = await fetch(`/api/availability?date=${date}&duration=${serviceDuration}`);
        const data = await response.json();

        if (data.availableSlots && data.availableSlots.length > 0) {
            renderTimeSlots(data.availableSlots);
        } else {
            timeSlotsContainer.innerHTML = '<p class="loading-message">Nenhum horário disponível para esta data. Por favor, selecione outra data.</p>';
        }
    } catch (error) {
        console.error('Error loading time slots:', error);
        timeSlotsContainer.innerHTML = '<p class="loading-message">Erro ao carregar horários. Por favor, tente novamente.</p>';
    }
}

function renderTimeSlots(slots) {
    const timeSlotsContainer = document.getElementById('timeSlots');
    timeSlotsContainer.innerHTML = '';

    slots.forEach(slot => {
        const timeSlotBtn = document.createElement('button');
        timeSlotBtn.type = 'button';
        timeSlotBtn.className = 'time-slot';
        timeSlotBtn.textContent = slot.time;
        timeSlotBtn.setAttribute('data-testid', `button-time-${slot.time.replace(':', '-')}`);

        if (!slot.available) {
            timeSlotBtn.classList.add('disabled');
            timeSlotBtn.disabled = true;
        } else {
            timeSlotBtn.addEventListener('click', function() {
                // Remove selected class from all slots
                document.querySelectorAll('.time-slot').forEach(btn => {
                    btn.classList.remove('selected');
                });
                // Add selected class to clicked slot
                this.classList.add('selected');
            });
        }

        timeSlotsContainer.appendChild(timeSlotBtn);
    });
}

// ===== BOOKING SUMMARY =====
function updateBookingSummary() {
    const summaryContainer = document.getElementById('bookingSummary');
    if (!summaryContainer) return;

    const service = state.selectedService;
    const date = state.selectedDate;
    const time = state.selectedTime;
    const name = state.bookingData.name;
    const email = state.bookingData.email;
    const phone = state.bookingData.phone;

    // Format date
    const dateObj = new Date(date);
    const formattedDate = dateObj.toLocaleDateString('pt-PT', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    summaryContainer.innerHTML = `
        <div class="summary-item">
            <span class="summary-label">Serviço:</span>
            <span class="summary-value">${service.name}</span>
        </div>
        <div class="summary-item">
            <span class="summary-label">Data:</span>
            <span class="summary-value">${formattedDate}</span>
        </div>
        <div class="summary-item">
            <span class="summary-label">Horário:</span>
            <span class="summary-value">${time}</span>
        </div>
        <div class="summary-item">
            <span class="summary-label">Duração:</span>
            <span class="summary-value">${service.duration} minutos</span>
        </div>
        <div class="summary-item">
            <span class="summary-label">Nome:</span>
            <span class="summary-value">${name}</span>
        </div>
        <div class="summary-item">
            <span class="summary-label">Email:</span>
            <span class="summary-value">${email}</span>
        </div>
        <div class="summary-item">
            <span class="summary-label">Telefone:</span>
            <span class="summary-value">${phone}</span>
        </div>
        <div class="summary-item">
            <span class="summary-label">Total:</span>
            <span class="summary-value">${service.price}</span>
        </div>
    `;
}

// ===== FORM SUBMISSION =====
async function handleFormSubmit(event) {
    event.preventDefault();

    const submitBtn = event.target.querySelector('button[type="submit"]');
    const btnText = submitBtn.querySelector('.btn-text');
    const btnLoading = submitBtn.querySelector('.btn-loading');

    // Show loading state
    btnText.style.display = 'none';
    btnLoading.style.display = 'inline-flex';
    submitBtn.disabled = true;

    try {
        // Prepare booking data
        const bookingData = {
            service: state.selectedService,
            date: state.selectedDate,
            time: state.selectedTime,
            client: {
                name: state.bookingData.name,
                email: state.bookingData.email,
                phone: state.bookingData.phone,
                notes: state.bookingData.notes
            }
        };

        // Send to API
        const response = await fetch('/api/book', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(bookingData)
        });

        const result = await response.json();

        if (response.ok) {
            // Show success modal
            showSuccessModal();

            // Reset form after short delay
            setTimeout(() => {
                resetBookingForm();
            }, 2000);
        } else {
            throw new Error(result.message || 'Erro ao processar agendamento');
        }
    } catch (error) {
        console.error('Error submitting booking:', error);
        alert('Erro ao confirmar agendamento. Por favor, tente novamente.');

        // Reset button state
        btnText.style.display = 'inline';
        btnLoading.style.display = 'none';
        submitBtn.disabled = false;
    }
}

function showSuccessModal() {
    const modal = document.getElementById('successModal');
    if (modal) {
        modal.classList.add('active');
    }
}

function closeModal() {
    const modal = document.getElementById('successModal');
    if (modal) {
        modal.classList.remove('active');
    }
}

function resetBookingForm() {
    // Reset form
    document.getElementById('bookingForm').reset();

    // Reset state
    state.currentStep = 1;
    state.selectedService = null;
    state.selectedDate = null;
    state.selectedTime = null;
    state.bookingData = {};

    // Reset steps
    document.querySelectorAll('.form-step').forEach(step => {
        step.classList.remove('active');
    });
    document.querySelector('.form-step[data-step="1"]').classList.add('active');

    // Reset step indicators
    updateStepIndicators(1);

    // Reset time slots
    const timeSlotsContainer = document.getElementById('timeSlots');
    if (timeSlotsContainer) {
        timeSlotsContainer.innerHTML = '<p class="loading-message">Selecione uma data para ver horários disponíveis</p>';
    }

    // Reset button state
    const submitBtn = document.querySelector('button[type="submit"]');
    const btnText = submitBtn.querySelector('.btn-text');
    const btnLoading = submitBtn.querySelector('.btn-loading');
    btnText.style.display = 'inline';
    btnLoading.style.display = 'none';
    submitBtn.disabled = false;

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===== INITIALIZE ON DOM LOAD =====
document.addEventListener('DOMContentLoaded', () => {
    // Initialize carousel
    initCarousel();

    // Initialize date/time picker
    initDateTimePicker();

    // Initialize form submission
    const bookingForm = document.getElementById('bookingForm');
    if (bookingForm) {
        bookingForm.addEventListener('submit', handleFormSubmit);
    }

    // Smooth scroll for all anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
});

// Close modal when clicking outside
document.addEventListener('click', (event) => {
    const modal = document.getElementById('successModal');
    if (modal && event.target === modal) {
        closeModal();
    }
});
