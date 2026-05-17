const express = require('express')
const fs = require('fs')
const path = require('path')

const app = express()
app.use(express.json())

// ─────────────────────────────────────────
// FILE PATHS
// ─────────────────────────────────────────
const roomsFile = path.join(__dirname, 'data', 'rooms.json')
const guestsFile = path.join(__dirname, 'data', 'guests.json')
const bookingsFile = path.join(__dirname, 'data', 'bookings.json')

// ─────────────────────────────────────────
// HELPER FUNCTIONS
// ─────────────────────────────────────────
const readFile = (filePath) => JSON.parse(fs.readFileSync(filePath, 'utf-8'))
const writeFile = (filePath, data) => fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8')

// ─────────────────────────────────────────
// MIDDLEWARE - Logger
// ─────────────────────────────────────────
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`)
    next()
})

// ─────────────────────────────────────────
// HOME ROUTE
// ─────────────────────────────────────────
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to the Hotel Booking API',
        endpoints: {
            rooms: '/rooms',
            guests: '/guests',
            bookings: '/bookings'
        }
    })
})

// ═════════════════════════════════════════
// ROOMS
// ═════════════════════════════════════════

// GET all rooms
app.get('/rooms', (req, res) => {
    const rooms = readFile(roomsFile)
    res.status(200).json({
        success: true,
        count: rooms.length,
        data: rooms
    })
})

// GET single room by id
app.get('/rooms/:id', (req, res) => {
    const rooms = readFile(roomsFile)
    const room = rooms.find(r => r.id === parseInt(req.params.id))

    if (!room) {
        return res.status(404).json({ success: false, message: 'Room not found' })
    }

    res.status(200).json({ success: true, data: room })
})

// POST add a new room
app.post('/rooms', (req, res) => {
    const rooms = readFile(roomsFile)
    const { name, type, price, capacity, description, rating } = req.body

    if (!name || !type || !price || !capacity) {
        return res.status(400).json({ success: false, message: 'Name, type, price and capacity are required' })
    }

    const newRoom = {
        id: rooms.length + 1,
        name,
        type,
        price,
        available: true,
        rating: rating || 0,
        capacity,
        description: description || ''
    }

    rooms.push(newRoom)
    writeFile(roomsFile, rooms)

    res.status(201).json({ success: true, data: newRoom })
})

// PUT update a room
app.put('/rooms/:id', (req, res) => {
    const rooms = readFile(roomsFile)
    const index = rooms.findIndex(r => r.id === parseInt(req.params.id))

    if (index === -1) {
        return res.status(404).json({ success: false, message: 'Room not found' })
    }

    rooms[index] = { ...rooms[index], ...req.body }
    writeFile(roomsFile, rooms)

    res.status(200).json({ success: true, data: rooms[index] })
})

// DELETE a room
app.delete('/rooms/:id', (req, res) => {
    const rooms = readFile(roomsFile)
    const index = rooms.findIndex(r => r.id === parseInt(req.params.id))

    if (index === -1) {
        return res.status(404).json({ success: false, message: 'Room not found' })
    }

    const deleted = rooms.splice(index, 1)
    writeFile(roomsFile, rooms)

    res.status(200).json({ success: true, message: 'Room deleted', data: deleted[0] })
})

// ═════════════════════════════════════════
// GUESTS
// ═════════════════════════════════════════

// GET all guests
app.get('/guests', (req, res) => {
    const guests = readFile(guestsFile)
    res.status(200).json({ success: true, count: guests.length, data: guests })
})

// POST register a new guest
app.post('/guests/register', (req, res) => {
    const guests = readFile(guestsFile)
    const { name, email, password, phone, nationality } = req.body

    if (!name || !email || !password) {
        return res.status(400).json({ success: false, message: 'Name, email and password are required' })
    }

    const existing = guests.find(g => g.email === email)
    if (existing) {
        return res.status(400).json({ success: false, message: 'Guest with this email already exists' })
    }

    const newGuest = {
        id: guests.length + 1,
        name,
        email,
        password,
        phone: phone || '',
        nationality: nationality || ''
    }

    guests.push(newGuest)
    writeFile(guestsFile, guests)

    res.status(201).json({ success: true, message: 'Guest registered successfully', data: newGuest })
})

// POST login
app.post('/guests/login', (req, res) => {
    const guests = readFile(guestsFile)
    const { email, password } = req.body

    if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email and password are required' })
    }

    const guest = guests.find(g => g.email === email && g.password === password)

    if (!guest) {
        return res.status(401).json({ success: false, message: 'Invalid email or password' })
    }

    res.status(200).json({ success: true, message: 'Login successful', data: guest })
})

// ═════════════════════════════════════════
// BOOKINGS
// ═════════════════════════════════════════

// GET all bookings
app.get('/bookings', (req, res) => {
    const bookings = readFile(bookingsFile)
    res.status(200).json({ success: true, count: bookings.length, data: bookings })
})

// POST make a booking
app.post('/bookings', (req, res) => {
    const bookings = readFile(bookingsFile)
    const rooms = readFile(roomsFile)
    const { guestId, roomId, checkIn, checkOut, nights } = req.body

    if (!guestId || !roomId || !checkIn || !checkOut || !nights) {
        return res.status(400).json({ success: false, message: 'guestId, roomId, checkIn, checkOut and nights are required' })
    }

    const room = rooms.find(r => r.id === parseInt(roomId))
    if (!room) {
        return res.status(404).json({ success: false, message: 'Room not found' })
    }

    if (!room.available) {
        return res.status(400).json({ success: false, message: 'Room is not available' })
    }

    // Mark room as unavailable
    room.available = false
    writeFile(roomsFile, rooms)

    const newBooking = {
        id: bookings.length + 1,
        guestId,
        roomId,
        roomName: room.name,
        checkIn,
        checkOut,
        nights,
        totalPrice: room.price * nights,
        status: 'confirmed',
        bookedAt: new Date().toISOString()
    }

    bookings.push(newBooking)
    writeFile(bookingsFile, bookings)

    res.status(201).json({ success: true, data: newBooking })
})

// GET single booking
app.get('/bookings/:id', (req, res) => {
    const bookings = readFile(bookingsFile)
    const booking = bookings.find(b => b.id === parseInt(req.params.id))

    if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found' })
    }

    res.status(200).json({ success: true, data: booking })
})

// DELETE cancel a booking
app.delete('/bookings/:id', (req, res) => {
    const bookings = readFile(bookingsFile)
    const rooms = readFile(roomsFile)
    const index = bookings.findIndex(b => b.id === parseInt(req.params.id))

    if (index === -1) {
        return res.status(404).json({ success: false, message: 'Booking not found' })
    }

    const cancelled = bookings.splice(index, 1)[0]

    // Mark room as available again
    const room = rooms.find(r => r.id === cancelled.roomId)
    if (room) {
        room.available = true
        writeFile(roomsFile, rooms)
    }

    writeFile(bookingsFile, bookings)

    res.status(200).json({ success: true, message: 'Booking cancelled', data: cancelled })
})

// ─────────────────────────────────────────
// 404 HANDLER
// ─────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' })
})

// ─────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────
const port = 3000
app.listen(port, () => {
    console.log(`Hotel Booking API running on http://localhost:${port}`)
})
