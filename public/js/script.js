// Initialize map and variables
let myLocationMarker = null;
let myAccuracyCircle = null;
let mySocketId = null;
let watchId = null;

// Initialize the map
const map = L.map('map', {
    zoomControl: true,
    attributionControl: true
}).setView([0, 0], 2);

// Add OpenStreetMap tiles
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    maxZoom: 19
}).addTo(map);

// Initialize Socket.IO connection
const socket = io();

// Handle receiving our socket ID
socket.on('your-id', (id) => {
    mySocketId = id;
    console.log('Connected with ID:', id);
});

// Function to update location on map
function updateLocationOnMap(position) {
    const { latitude, longitude, accuracy } = position;

    // Create or update the marker
    if (!myLocationMarker) {
        // Create a new marker
        myLocationMarker = L.marker([latitude, longitude]).addTo(map);
        myLocationMarker.bindPopup('You are here').openPopup();
        
        // Create accuracy circle
        myAccuracyCircle = L.circle([latitude, longitude], {
            radius: accuracy,
            color: '#136AFF',
            fillColor: '#136AFF',
            fillOpacity: 0.15
        }).addTo(map);
        
        // Center map on first location
        map.setView([latitude, longitude], 15);
    } else {
        // Update existing marker and circle
        myLocationMarker.setLatLng([latitude, longitude]);
        myAccuracyCircle.setLatLng([latitude, longitude]);
        myAccuracyCircle.setRadius(accuracy);
    }
}

// Function to update other users' markers
function updateOtherMarker(userId, position) {
    const { latitude, longitude, accuracy } = position;
    
    if (!userMarkers.has(userId)) {
        // Create new marker for other user
        const marker = L.marker([latitude, longitude], {
            icon: L.divIcon({
                className: 'other-user-marker',
                html: '📍',
                iconSize: [25, 25],
                iconAnchor: [12, 25]
            })
        });
        const accuracyCircle = L.circle([latitude, longitude], {
            radius: accuracy,
            color: '#FF4444',
            fillColor: '#FF4444',
            fillOpacity: 0.2
        });
        
        marker.bindPopup(`Other User`);
        marker.addTo(map);
        accuracyCircle.addTo(map);
        userMarkers.set(userId, { marker, accuracyCircle });
    } else {
        // Update existing marker
        const { marker, accuracyCircle } = userMarkers.get(userId);
        marker.setLatLng([latitude, longitude]);
        accuracyCircle.setLatLng([latitude, longitude]);
        accuracyCircle.setRadius(accuracy);
    }
}

// Function to remove a marker
function removeMarker(userId) {
    if (userMarkers.has(userId)) {
        const { marker, accuracyCircle } = userMarkers.get(userId);
        marker.remove();
        accuracyCircle.remove();
        userMarkers.delete(userId);
    }
}

// Handle receiving location updates from server
socket.on('receive-location', (data) => {
    updateMarker(data.id, {
        latitude: data.latitude,
        longitude: data.longitude,
        accuracy: data.accuracy
    });
    
    // If this is our first location or our own location, center the map
    if (data.id === mySocketId) {
        map.setView([data.latitude, data.longitude], 15);
    }
});

// Handle user disconnection
socket.on('user-disconnected', (userId) => {
    removeMarker(userId);
});

// Socket event handlers
socket.on('your-id', (id) => {
    mySocketId = id;
    startLocationUpdates();
});

// Function to get and send location
function sendLocation(position) {
    const locationData = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy
    };
    
    // Update map and send to server
    updateLocationOnMap(locationData);
    socket.emit('send-location', locationData);
}

// Function to handle location errors
function handleLocationError(error) {
    console.error('Error getting location:', error);
    if (error.code === 1) { // PERMISSION_DENIED
        alert('Please allow location access to use this app');
    }
}

// Function to start location updates
function startLocationUpdates() {
    if ('geolocation' in navigator) {
        const options = {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0
        };

        // Get initial location
        navigator.geolocation.getCurrentPosition(
            position => sendLocation(position),
            handleLocationError,
            options
        );

        // Set up periodic updates
        setInterval(() => {
            navigator.geolocation.getCurrentPosition(
                position => sendLocation(position),
                handleLocationError,
                options
            );
        }, 5000);
    } else {
        alert('Geolocation is not supported by your browser');
    }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    // Request location permission immediately
    if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(() => {
            console.log('Location permission granted');
        });
    }
});
