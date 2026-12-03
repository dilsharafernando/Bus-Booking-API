// Replace with your actual ICET API domain
const BASE_URL = "https://your-api-domain.com/api/BusBooking";

// Page load weddi locations saha bookings load kirima
LoadLocations();
LoadBookingsOnAction();

// 1. LOGIN FUNCTION
function LoginOnAction() {
    const myHeaders = new Headers();
    myHeaders.append("Content-Type", "application/json");

    const raw = JSON.stringify({
        "userName": document.getElementById("txtUsername").value,
        "password": document.getElementById("txtPassword").value
    });

    const requestOptions = {
        method: "POST",
        headers: myHeaders,
        body: raw,
        redirect: "follow"
    };

    fetch(BASE_URL + "/login", requestOptions)
        .then((response) => response.json())
        .then((result) => {
            if (result.result === true) {
                document.getElementById("lblMessage").innerHTML = `<span class="text-success">Login Successful!</span>`;
                if (result.data && result.data.userId) {
                    document.getElementById("txtCustId").value = result.data.userId;
                }
            } else {
                document.getElementById("lblMessage").innerHTML = `<span class="text-danger">${result.message || "Login Failed!"}</span>`;
            }
        })
        .catch((error) => console.error(error));
}

// 2. LOAD BUS LOCATIONS (DROPDOWNS)
function LoadLocations() {
    const requestOptions = {
        method: "GET",
        redirect: "follow"
    };

    fetch(BASE_URL + "/GetBusLocations", requestOptions)
        .then((response) => response.json())
        .then((result) => {
            const locations = result.data ? result.data : result;
            let options = "";

            for (let i = 0; i < locations.length; i++) {
                let id = locations[i].locationId || locations[i].id;
                let name = locations[i].locationName || locations[i].name;
                options += `<option value="${id}">${name}</option>`;
            }

            document.getElementById("cmbFromLocation").innerHTML = options;
            document.getElementById("cmbToLocation").innerHTML = options;
        })
        .catch((error) => console.error(error));
}

// 3. SEARCH BUSES
function SearchBusOnAction() {
    let from = document.getElementById("cmbFromLocation").value;
    let to = document.getElementById("cmbToLocation").value;
    let date = document.getElementById("txtTravelDate").value;

    const requestOptions = {
        method: "GET",
        redirect: "follow"
    };

    fetch(`${BASE_URL}/searchBus?fromLocation=${from}&toLocation=${to}&travelDate=${date}`, requestOptions)
        .then((response) => response.json())
        .then((result) => {
            const buses = result.data ? result.data : result;
            let rows = "";

            for (let i = 0; i < buses.length; i++) {
                let id = buses[i].scheduleId || buses[i].id;
                rows += `
                    <tr>
                        <td>${id}</td>
                        <td>${buses[i].busName}</td>
                        <td>${buses[i].busVehicleNo || "-"}</td>
                        <td>${buses[i].price}</td>
                        <td>${buses[i].totalSeats}</td>
                        <td>
                            <input type="button" class="btn btn-primary btn-sm" value="Select" onclick="SelectBusOnAction(${id})">
                        </td>
                    </tr>
                `;
            }

            document.getElementById("tblBuses").innerHTML = rows;
        })
        .catch((error) => console.error(error));
}

// Table eken Select click kalama Schedule ID eka form ekata danna
function SelectBusOnAction(scheduleId) {
    document.getElementById("txtScheduleId").value = scheduleId;
}

// 4. BOOK TICKET (POST)
function BookTicketOnAction() {
    const myHeaders = new Headers();
    myHeaders.append("Content-Type", "application/json");

    const raw = JSON.stringify({
        "custId": Number(document.getElementById("txtCustId").value),
        "bookingDate": new Date().toISOString(),
        "scheduleId": Number(document.getElementById("txtScheduleId").value),
        "busBookingPassengers": [
            {
                "passengerName": document.getElementById("txtPassengerName").value,
                "age": Number(document.getElementById("txtAge").value),
                "gender": document.getElementById("cmbGender").value,
                "seatNo": Number(document.getElementById("txtSeatNo").value)
            }
        ]
    });

    const requestOptions = {
        method: "POST",
        headers: myHeaders,
        body: raw,
        redirect: "follow"
    };

    fetch(BASE_URL + "/PostBusBooking", requestOptions)
        .then((response) => response.json())
        .then((result) => {
            if (result.result === false) {
                document.getElementById("lblMessage").innerHTML = `<span class="text-danger">${result.message}</span>`;
            } else {
                document.getElementById("lblMessage").innerHTML = `<span class="text-success">Ticket Booked Successfully!</span>`;
                LoadBookingsOnAction();
            }
        })
        .catch((error) => console.error(error));
}

// 5. LOAD ALL BOOKINGS (GET)
function LoadBookingsOnAction() {
    const requestOptions = {
        method: "GET",
        redirect: "follow"
    };

    fetch(BASE_URL + "/GetAllBusBookings", requestOptions)
        .then((response) => response.json())
        .then((result) => {
            const bookings = result.data ? result.data : result;
            let rows = "";

            for (let i = 0; i < bookings.length; i++) {
                let id = bookings[i].bookingId || bookings[i].id;
                let passenger = bookings[i].busBookingPassengers ? bookings[i].busBookingPassengers[0] : {};

                rows += `
                    <tr>
                        <td>${id}</td>
                        <td>${bookings[i].scheduleId}</td>
                        <td>${passenger.passengerName || "-"}</td>
                        <td>${passenger.seatNo || "-"}</td>
                        <td>
                            <input type="button" class="btn btn-danger btn-sm" value="Cancel" onclick="CancelBookingOnAction(${id})">
                        </td>
                    </tr>
                `;
            }

            document.getElementById("tblBookings").innerHTML = rows;
        })
        .catch((error) => console.error(error));
}

// 6. CANCEL BOOKING (DELETE)
function CancelBookingOnAction(bookingId) {
    const requestOptions = {
        method: "DELETE",
        redirect: "follow"
    };

    fetch(`${BASE_URL}/DeleteBusBooking?id=${bookingId}`, requestOptions)
        .then((response) => response.json())
        .then((result) => {
            document.getElementById("lblMessage").innerHTML = `<span class="text-warning">Booking #${bookingId} Cancelled!</span>`;
            LoadBookingsOnAction();
        })
        .catch((error) => console.error(error));
}