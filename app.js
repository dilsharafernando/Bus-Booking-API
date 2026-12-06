// FreeProjectAPI BusBooking Base URL
const BASE_URL = "https://api.freeprojectapi.com/api/BusBooking";
const LOCAL_BOOKINGS_KEY = "bus_booking_local_bookings_v1";

// ==================== SHARED HELPERS ====================

/**
 * Display a status alert message above the main content.
 * @param {string} text - Message text to display.
 * @param {"success"|"danger"|"warning"|"info"} [type="info"] - Bootstrap text color variant.
 */
function showMessage(text, type = "info") {
    const msgEl = document.getElementById("lblMessage");
    if (msgEl) {
        msgEl.innerHTML = `<span class="text-${type}">${escapeHtml(text)}</span>`;
    }
}

/**
 * Escape HTML special characters before inserting dynamic text into table rows.
 * @param {any} value - Raw value to escape.
 * @returns {string} Escaped safe string.
 */
function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

/**
 * Send a fetch request to the BusBooking API, parse JSON, and throw on HTTP errors.
 * @param {string} path - Endpoint path and query string relative to BASE_URL.
 * @param {RequestInit} [options] - Optional fetch request options.
 * @returns {Promise<any>} Parsed JSON payload.
 */
async function apiRequest(path, options = {}) {
    const response = await fetch(`${BASE_URL}${path}`, { redirect: "follow", ...options });
    const data = await response.json().catch(() => null);

    if (!response.ok) {
        const errMsg = (data && (data.message || data.title || data.error)) || `HTTP ${response.status}`;
        throw new Error(errMsg);
    }

    return data;
}

/**
 * Extract an array from either a raw array response or a wrapped API response object.
 * @param {any} result - Parsed JSON response.
 * @returns {Array<any>} Extracted array of records.
 */
function extractList(result) {
    if (Array.isArray(result)) return result;
    if (!result || typeof result !== "object") return [];
    if (Array.isArray(result.data)) return result.data;
    return Object.values(result).find(Array.isArray) || [];
}

// ==================== LOCAL BOOKING FALLBACK CACHE ====================

/**
 * Read locally cached bookings from localStorage (used when the public demo API returns an empty list).
 * @returns {Array<Object>} Locally stored bookings.
 */
function getLocalBookings() {
    try {
        const raw = window.localStorage.getItem(LOCAL_BOOKINGS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

/**
 * Save a newly created booking in localStorage so it remains visible in the bookings table.
 * @param {Object} booking - Booking record to store.
 */
function saveLocalBooking(booking) {
    try {
        const list = getLocalBookings();
        list.push(booking);
        window.localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(list));
    } catch {
        // Ignore storage errors in restricted environments
    }
}

/**
 * Remove a cancelled booking from localStorage by ID.
 * @param {number|string} bookingId - Booking ID to remove.
 */
function removeLocalBooking(bookingId) {
    try {
        const remaining = getLocalBookings().filter((b) => String(b.bookingId ?? b.id) !== String(bookingId));
        window.localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(remaining));
    } catch {
        // Ignore storage errors
    }
}

/**
 * Merge remote API bookings with locally cached bookings, avoiding duplicates by bookingId.
 * @param {Array<Object>} remoteBookings - Bookings returned by the API.
 * @returns {Array<Object>} Combined booking list.
 */
function mergeBookings(remoteBookings) {
    const merged = [...remoteBookings];
    const existingIds = new Set(remoteBookings.map((b) => String(b.bookingId ?? b.id)));

    for (const localBooking of getLocalBookings()) {
        const id = String(localBooking.bookingId ?? localBooking.id);
        if (!existingIds.has(id)) {
            merged.push(localBooking);
        }
    }

    return merged;
}

// ==================== 1. LOGIN ====================

/**
 * Authenticate the user with username and password and populate Customer ID on success.
 */
async function LoginOnAction() {
    const userName = document.getElementById("txtUsername").value.trim();
    const password = document.getElementById("txtPassword").value;

    if (!userName || !password) {
        showMessage("Please enter both Username and Password.", "warning");
        return;
    }

    try {
        const result = await apiRequest("/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userName, password })
        });

        if (result && result.result === true) {
            showMessage("Login Successful!", "success");
            if (result.data && result.data.userId) {
                document.getElementById("txtCustId").value = result.data.userId;
            }
        } else {
            showMessage((result && result.message) || "Login Failed!", "danger");
        }
    } catch (error) {
        console.error("Login error:", error);
        showMessage(`Login failed: ${error.message}`, "danger");
    }
}

// ==================== 2. LOAD LOCATIONS ====================

/**
 * Fetch available bus locations and populate the From and To dropdown lists.
 */
async function LoadLocations() {
    try {
        const result = await apiRequest("/GetBusLocations");
        const locations = extractList(result);
        let options = "";

        for (const loc of locations) {
            const id = loc.locationId ?? loc.id;
            const name = loc.locationName || loc.name || `Location ${id}`;
            options += `<option value="${escapeHtml(id)}">${escapeHtml(name)}</option>`;
        }

        const fromSelect = document.getElementById("cmbFromLocation");
        const toSelect = document.getElementById("cmbToLocation");
        fromSelect.innerHTML = options;
        toSelect.innerHTML = options;

        // Default To Location to the second option when available
        if (toSelect.options.length > 1) {
            toSelect.selectedIndex = 1;
        }
    } catch (error) {
        console.error("LoadLocations error:", error);
        showMessage(`Failed to load locations: ${error.message}`, "danger");
    }
}

// ==================== 3. BUS SCHEDULES & SEARCH ====================

/**
 * Render an array of bus schedule objects into the buses table.
 * @param {Array<Object>} buses - List of bus schedule records.
 */
function DisplayBusesTable(buses) {
    const tableBody = document.getElementById("tblBuses");

    if (!Array.isArray(buses) || buses.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="6" class="text-center text-secondary">No buses found.</td></tr>`;
        return;
    }

    let rows = "";

    for (const bus of buses) {
        const id = bus.scheduleId ?? bus.id;
        const busName = bus.busName || bus.vendorName || "-";
        const vehicleNo = bus.busVehicleNo || bus.vehicleNo || "-";
        const price = bus.price ?? bus.fare ?? "-";
        const seats = bus.totalSeats ?? bus.availableSeats ?? "-";

        rows += `
            <tr>
                <td>${escapeHtml(id)}</td>
                <td>${escapeHtml(busName)}</td>
                <td>${escapeHtml(vehicleNo)}</td>
                <td>${escapeHtml(price)}</td>
                <td>${escapeHtml(seats)}</td>
                <td>
                    <input type="button" class="btn btn-primary btn-sm" value="Select" onclick="SelectBusOnAction('${escapeHtml(id)}')">
                </td>
            </tr>
        `;
    }

    tableBody.innerHTML = rows;
}

/**
 * Fetch all available bus schedules from the API and display them in the buses table.
 */
async function LoadAllBusesOnAction() {
    try {
        const result = await apiRequest("/GetBusSchedules");
        DisplayBusesTable(extractList(result));
    } catch (error) {
        console.error("LoadAllBuses error:", error);
        document.getElementById("tblBuses").innerHTML =
            `<tr><td colspan="6" class="text-center text-danger">Unable to load buses (${escapeHtml(error.message)}).</td></tr>`;
    }
}

/**
 * Search available buses by origin, destination, and travel date and render results in the table.
 */
async function SearchBusOnAction() {
    const from = document.getElementById("cmbFromLocation").value;
    const to = document.getElementById("cmbToLocation").value;
    const date = document.getElementById("txtTravelDate").value;

    if (!from || !to) {
        showMessage("Please select both From and To locations.", "warning");
        return;
    }
    if (from === to) {
        showMessage("From Location and To Location cannot be the same.", "warning");
        return;
    }

    const params = new URLSearchParams({ fromLocation: from, toLocation: to });
    if (date) {
        params.set("travelDate", date);
    }

    try {
        let result;
        try {
            result = await apiRequest(`/searchBus?${params.toString()}`);
        } catch (err) {
            result = await apiRequest(`/searchBus2?${params.toString()}`);
        }

        const buses = extractList(result);
        DisplayBusesTable(buses);

        if (buses.length === 0) {
            showMessage("No buses found for the selected route/date. Click 'All Buses' to view all schedules.", "warning");
        } else {
            showMessage(`Found ${buses.length} bus(es).`, "success");
        }
    } catch (error) {
        console.error("SearchBus error:", error);
        showMessage(`Search failed: ${error.message}`, "danger");
    }
}

/**
 * Fill the Schedule ID field in the booking form when a bus row is selected.
 * @param {number|string} scheduleId - Selected bus schedule ID.
 */
function SelectBusOnAction(scheduleId) {
    document.getElementById("txtScheduleId").value = scheduleId;
    showMessage(`Selected Bus Schedule #${scheduleId}.`, "info");
}

// ==================== 4. BOOK TICKET ====================

/**
 * Validate inputs, submit a new bus ticket booking, and refresh the bookings table.
 */
async function BookTicketOnAction() {
    const scheduleId = Number(document.getElementById("txtScheduleId").value);
    const custId = Number(document.getElementById("txtCustId").value) || 1;
    const passengerName = document.getElementById("txtPassengerName").value.trim();
    const age = Number(document.getElementById("txtAge").value);
    const gender = document.getElementById("cmbGender").value;
    const seatNo = Number(document.getElementById("txtSeatNo").value);

    if (!scheduleId || scheduleId < 1) {
        showMessage("Please select a bus or enter a valid Schedule ID.", "warning");
        return;
    }
    if (!passengerName) {
        showMessage("Please enter the Passenger Name.", "warning");
        return;
    }
    if (!seatNo || seatNo < 1) {
        showMessage("Please enter a valid Seat No.", "warning");
        return;
    }

    const payload = {
        bookingId: 0,
        custId,
        bookingDate: new Date().toISOString(),
        scheduleId,
        busBookingPassengers: [
            {
                passengerId: 0,
                bookingId: 0,
                passengerName,
                age: age > 0 ? age : 18,
                gender,
                seatNo
            }
        ]
    };

    try {
        const result = await apiRequest("/PostBusBooking", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        console.log("PostBusBooking response:", result);

        if (result && result.result === false) {
            showMessage(result.message || "Booking failed.", "danger");
            return;
        }

        // Persist the booked ticket locally as well so it displays even if GetAllBusBookings returns empty
        const returnedId = (result && (result.bookingId || (result.data && result.data.bookingId))) || Date.now();
        saveLocalBooking({
            ...payload,
            bookingId: returnedId,
            isLocalFallback: true
        });

        showMessage("Ticket Booked Successfully!", "success");
        await LoadBookingsOnAction();
    } catch (error) {
        console.error("BookTicket error:", error);
        showMessage(`Booking failed: ${error.message}`, "danger");
    }
}

// ==================== 5. VIEW & CANCEL BOOKINGS ====================

/**
 * Fetch all bus bookings from the API, merge local fallback bookings, and render the table.
 */
async function LoadBookingsOnAction() {
    const tableBody = document.getElementById("tblBookings");

    try {
        const result = await apiRequest("/GetAllBusBookings");
        console.log("GetAllBusBookings response:", result);

        if (result && result.result === false) {
            const localOnly = getLocalBookings();
            if (localOnly.length === 0) {
                tableBody.innerHTML = `<tr><td colspan="5" class="text-center text-danger">${escapeHtml(result.message || "Failed to load bookings.")}</td></tr>`;
                return;
            }
            renderBookingsRows(localOnly);
            return;
        }

        const remoteBookings = extractList(result);
        const bookings = mergeBookings(remoteBookings);
        renderBookingsRows(bookings);
    } catch (error) {
        console.error("LoadBookings error:", error);
        const localOnly = getLocalBookings();
        if (localOnly.length > 0) {
            renderBookingsRows(localOnly);
        } else {
            tableBody.innerHTML = `<tr><td colspan="5" class="text-center text-danger">Unable to load bookings (${escapeHtml(error.message)}).</td></tr>`;
        }
    }
}

/**
 * Render booking rows into the bookings table body.
 * @param {Array<Object>} bookings - Combined list of booking objects.
 */
function renderBookingsRows(bookings) {
    const tableBody = document.getElementById("tblBookings");

    if (!Array.isArray(bookings) || bookings.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center text-secondary">No bookings found.</td></tr>`;
        return;
    }

    let rows = "";

    for (const booking of bookings) {
        const id = booking.bookingId ?? booking.id;
        const passenger = (Array.isArray(booking.busBookingPassengers) && booking.busBookingPassengers[0]) || {};
        const passengerName = passenger.passengerName || booking.passengerName || "-";
        const seatNo = passenger.seatNo ?? booking.seatNo ?? booking.noOfSeats ?? "-";

        rows += `
            <tr>
                <td>${escapeHtml(id)}</td>
                <td>${escapeHtml(booking.scheduleId ?? "-")}</td>
                <td>${escapeHtml(passengerName)}</td>
                <td>${escapeHtml(seatNo)}</td>
                <td>
                    <input type="button" class="btn btn-danger btn-sm" value="Cancel" onclick="CancelBookingOnAction('${escapeHtml(id)}')">
                </td>
            </tr>
        `;
    }

    tableBody.innerHTML = rows;
}

/**
 * Cancel an existing booking by ID from both the API and local cache, then refresh the table.
 * @param {number|string} bookingId - Booking ID to delete.
 */
async function CancelBookingOnAction(bookingId) {
    try {
        const result = await apiRequest(`/DeleteBusBooking?id=${encodeURIComponent(bookingId)}`, {
            method: "DELETE"
        });

        if (result && result.result === false) {
            // If this booking was only stored locally, still allow removing it from local cache
            const wasLocal = getLocalBookings().some((b) => String(b.bookingId ?? b.id) === String(bookingId));
            if (!wasLocal) {
                showMessage(result.message || "Cancel failed.", "danger");
                return;
            }
        }
    } catch (error) {
        const wasLocal = getLocalBookings().some((b) => String(b.bookingId ?? b.id) === String(bookingId));
        if (!wasLocal) {
            console.error("CancelBooking error:", error);
            showMessage(`Cancel failed: ${error.message}`, "danger");
            return;
        }
    }

    removeLocalBooking(bookingId);
    showMessage(`Booking #${bookingId} Cancelled!`, "warning");
    await LoadBookingsOnAction();
}

// ==================== INITIALIZATION ====================

// Default Travel Date to today if empty, then load locations, buses, and bookings
const travelDateInput = document.getElementById("txtTravelDate");
if (travelDateInput && !travelDateInput.value) {
    travelDateInput.value = new Date().toISOString().split("T")[0];
}
LoadLocations();
LoadAllBusesOnAction();
LoadBookingsOnAction();
