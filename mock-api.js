/**
 * Temporary Mock API for local browser testing of Bus Booking without the ICET backend.
 * Remove <script src="mock-api.js"></script> from index.html once BASE_URL in app.js is set to the real backend.
 */
(function () {
    const STORAGE_KEY_BOOKINGS = "bus_booking_mock_bookings_v1";
    const originalFetch = window.fetch ? window.fetch.bind(window) : null;
    const memoryFallback = {};

    function readStore(key, defaultValue) {
        try {
            const raw = window.localStorage.getItem(key);
            if (raw === null) {
                writeStore(key, defaultValue);
                return JSON.parse(JSON.stringify(defaultValue));
            }
            return JSON.parse(raw);
        } catch (err) {
            if (!(key in memoryFallback)) {
                memoryFallback[key] = JSON.parse(JSON.stringify(defaultValue));
            }
            return JSON.parse(JSON.stringify(memoryFallback[key]));
        }
    }

    function writeStore(key, data) {
        try {
            window.localStorage.setItem(key, JSON.stringify(data));
        } catch (err) {
            memoryFallback[key] = JSON.parse(JSON.stringify(data));
        }
    }

    const demoUser = {
        userId: 1,
        userName: "admin",
        password: "1234",
        fullName: "Demo Customer"
    };

    const locations = [
        { locationId: 1, locationName: "Colombo" },
        { locationId: 2, locationName: "Kandy" },
        { locationId: 3, locationName: "Galle" },
        { locationId: 4, locationName: "Matara" },
        { locationId: 5, locationName: "Negombo" },
        { locationId: 6, locationName: "Kurunegala" }
    ];

    const schedules = [
        { scheduleId: 101, fromLocation: 1, toLocation: 2, busName: "Kandy Intercity Express", busVehicleNo: "NC-4521", price: 850, totalSeats: 40 },
        { scheduleId: 102, fromLocation: 1, toLocation: 2, busName: "Highland Super Luxury", busVehicleNo: "ND-8830", price: 1200, totalSeats: 32 },
        { scheduleId: 103, fromLocation: 2, toLocation: 1, busName: "Colombo Morning Express", busVehicleNo: "NC-4522", price: 850, totalSeats: 40 },
        { scheduleId: 104, fromLocation: 1, toLocation: 3, busName: "Southern Highway Liner", busVehicleNo: "SP-3011", price: 1100, totalSeats: 45 },
        { scheduleId: 105, fromLocation: 3, toLocation: 1, busName: "Galle Fort Express", busVehicleNo: "SP-3012", price: 1100, totalSeats: 45 },
        { scheduleId: 106, fromLocation: 1, toLocation: 4, busName: "Matara Highway AC", busVehicleNo: "SP-9910", price: 1400, totalSeats: 42 },
        { scheduleId: 107, fromLocation: 4, toLocation: 1, busName: "Ruhunu Express", busVehicleNo: "SP-9911", price: 1400, totalSeats: 42 },
        { scheduleId: 108, fromLocation: 1, toLocation: 5, busName: "Negombo Airport Shuttle", busVehicleNo: "WP-2204", price: 450, totalSeats: 28 },
        { scheduleId: 109, fromLocation: 1, toLocation: 6, busName: "Wayamba Express", busVehicleNo: "NW-6105", price: 750, totalSeats: 40 },
        { scheduleId: 110, fromLocation: 2, toLocation: 3, busName: "Hill to Coast Express", busVehicleNo: "CP-7741", price: 1650, totalSeats: 36 }
    ];

    const defaultBookings = [
        {
            bookingId: 1,
            custId: 1,
            bookingDate: "2026-12-05T08:00:00.000Z",
            scheduleId: 101,
            busBookingPassengers: [
                {
                    passengerName: "Kasun Perera",
                    age: 24,
                    gender: "Male",
                    seatNo: 5
                }
            ]
        },
        {
            bookingId: 2,
            custId: 1,
            bookingDate: "2026-12-05T09:15:00.000Z",
            scheduleId: 104,
            busBookingPassengers: [
                {
                    passengerName: "Nimali Silva",
                    age: 22,
                    gender: "Female",
                    seatNo: 12
                }
            ]
        }
    ];

    function jsonResponse(payload, status = 200) {
        return Promise.resolve(
            new Response(JSON.stringify(payload), {
                status,
                headers: { "Content-Type": "application/json" }
            })
        );
    }

    function parseBody(options) {
        if (!options || !options.body) return {};
        try {
            return JSON.parse(options.body);
        } catch (err) {
            return {};
        }
    }

    function nextId(items, idField) {
        let max = 0;
        for (const item of items) {
            const val = Number(item[idField]) || 0;
            if (val > max) max = val;
        }
        return max + 1;
    }

    window.fetch = function (input, options = {}) {
        const urlString = typeof input === "string" ? input : (input && input.url) || "";

        if (!urlString.includes("/api/BusBooking")) {
            return originalFetch ? originalFetch(input, options) : Promise.reject(new Error("fetch unavailable"));
        }

        const method = (options.method || "GET").toUpperCase();
        const safeOrigin = window.location.origin && window.location.origin !== "null"
            ? window.location.origin
            : "http://localhost";
        const parsedUrl = new URL(urlString, safeOrigin);
        const apiPrefix = "/api/BusBooking";
        const idx = parsedUrl.pathname.indexOf(apiPrefix);
        const route = idx >= 0 ? parsedUrl.pathname.slice(idx + apiPrefix.length) : parsedUrl.pathname;

        const bookings = readStore(STORAGE_KEY_BOOKINGS, defaultBookings);

        console.info(`[MOCK API] ${method} ${route}${parsedUrl.search}`);

        // 1. POST /login
        if (method === "POST" && route === "/login") {
            const body = parseBody(options);
            if (body.userName === demoUser.userName && body.password === demoUser.password) {
                return jsonResponse({
                    result: true,
                    message: "Login Successful!",
                    data: {
                        userId: demoUser.userId,
                        userName: demoUser.userName,
                        fullName: demoUser.fullName
                    }
                });
            }
            return jsonResponse({
                result: false,
                message: "Invalid username or password (demo: admin / 1234)"
            });
        }

        // 2. GET /GetBusLocations
        if (method === "GET" && route === "/GetBusLocations") {
            return jsonResponse({ result: true, data: locations });
        }

        // 2b. GET /GetBusSchedules
        if (method === "GET" && route === "/GetBusSchedules") {
            return jsonResponse({ result: true, data: schedules });
        }

        // 3. GET /searchBus?fromLocation=...&toLocation=...&travelDate=...
        if (method === "GET" && route === "/searchBus") {
            const fromId = Number(parsedUrl.searchParams.get("fromLocation"));
            const toId = Number(parsedUrl.searchParams.get("toLocation"));

            let matched = schedules.filter(
                (s) => s.fromLocation === fromId && s.toLocation === toId
            );

            // If user picked a route pair not explicitly seeded (and From != To), synthesize a demo bus so any pair can be tested
            if (matched.length === 0 && fromId && toId && fromId !== toId) {
                const fromName = (locations.find((l) => l.locationId === fromId) || {}).locationName || `Loc ${fromId}`;
                const toName = (locations.find((l) => l.locationId === toId) || {}).locationName || `Loc ${toId}`;
                matched = [
                    {
                        scheduleId: 200 + fromId * 10 + toId,
                        fromLocation: fromId,
                        toLocation: toId,
                        busName: `${fromName} - ${toName} Express`,
                        busVehicleNo: `NC-${fromId}${toId}00`,
                        price: 950,
                        totalSeats: 40
                    }
                ];
            }

            return jsonResponse({ result: true, data: matched });
        }

        // 4. POST /PostBusBooking
        if (method === "POST" && route === "/PostBusBooking") {
            const body = parseBody(options);
            const passengers = Array.isArray(body.busBookingPassengers) ? body.busBookingPassengers : [];
            const firstPassenger = passengers[0] || {};

            if (!body.scheduleId) {
                return jsonResponse({ result: false, message: "Please select or enter a valid Schedule ID." });
            }
            if (!firstPassenger.passengerName || !firstPassenger.passengerName.trim()) {
                return jsonResponse({ result: false, message: "Passenger Name is required." });
            }
            if (!firstPassenger.seatNo || Number(firstPassenger.seatNo) < 1) {
                return jsonResponse({ result: false, message: "Please enter a valid Seat No." });
            }

            const alreadyBooked = bookings.some(
                (b) =>
                    Number(b.scheduleId) === Number(body.scheduleId) &&
                    Array.isArray(b.busBookingPassengers) &&
                    b.busBookingPassengers.some((p) => Number(p.seatNo) === Number(firstPassenger.seatNo))
            );
            if (alreadyBooked) {
                return jsonResponse({
                    result: false,
                    message: `Seat #${firstPassenger.seatNo} is already booked on Schedule #${body.scheduleId}.`
                });
            }

            const newBooking = {
                bookingId: nextId(bookings, "bookingId"),
                custId: Number(body.custId) || 1,
                bookingDate: body.bookingDate || new Date().toISOString(),
                scheduleId: Number(body.scheduleId),
                busBookingPassengers: [
                    {
                        passengerName: firstPassenger.passengerName.trim(),
                        age: Number(firstPassenger.age) || 0,
                        gender: firstPassenger.gender || "Male",
                        seatNo: Number(firstPassenger.seatNo)
                    }
                ]
            };

            bookings.push(newBooking);
            writeStore(STORAGE_KEY_BOOKINGS, bookings);
            return jsonResponse({ result: true, message: "Ticket Booked Successfully!", data: newBooking });
        }

        // 5. GET /GetAllBusBookings
        if (method === "GET" && route === "/GetAllBusBookings") {
            return jsonResponse({ result: true, data: bookings });
        }

        // 6. DELETE /DeleteBusBooking?id=...
        if (method === "DELETE" && route === "/DeleteBusBooking") {
            const bookingId = Number(parsedUrl.searchParams.get("id"));
            const remaining = bookings.filter((b) => Number(b.bookingId) !== bookingId);
            writeStore(STORAGE_KEY_BOOKINGS, remaining);
            return jsonResponse({ result: true, message: `Booking #${bookingId} cancelled.` });
        }

        return jsonResponse({ result: false, message: `Mock route not found: ${method} ${route}` }, 404);
    };

    console.info("[MOCK API] Enabled for /api/BusBooking (demo login: admin / 1234)");
})();
