
import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import './App.css'

const categories = [
    'All Vehicles', 'Car', 'Bike', 'Scooter', 'Auto Rickshaw',
    'Truck', 'Bus', 'Tractor', 'E-Rickshaw',
    'Commercial Vehicle', 'JCB'
]

const emptyForm = {
    category: 'Car',
    model: '',
    price: '',
    year: '',
    location: '',
    phone: '',
    details: '',
    photo: []
}

const styles = {
    page: {
        minHeight: '100vh',
        background: '#f4f6fa',
        color: '#17243a',
        fontFamily: 'Arial, sans-serif'
    },
    header: {
        background: '#10213b',
        color: 'white',
        padding: '18px 5%',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px'
    },
    logo: {
        fontSize: '27px',
        fontWeight: 'bold',
        letterSpacing: '1px'
    },
    button: {
        padding: '11px 18px',
        border: 'none',
        borderRadius: '7px',
        background: '#e6a52e',
        color: '#10213b',
        fontWeight: 'bold',
        cursor: 'pointer'
    },
    container: {
        width: '90%',
        maxWidth: '1150px',
        margin: 'auto'
    },
    card: {
        background: 'white',
        padding: '22px',
        borderRadius: '12px',
        marginTop: '22px',
        boxShadow: '0 3px 15px rgba(0,0,0,0.06)'
    },
    input: {
        width: '100%',
        padding: '12px',
        margin: '8px 0 16px',
        border: '1px solid #d4d9e2',
        borderRadius: '7px',
        boxSizing: 'border-box',
        fontSize: '15px'
    },
    primary: {
        width: '100%',
        padding: '14px',
        background: '#10213b',
        color: 'white',
        border: 'none',
        borderRadius: '7px',
        fontWeight: 'bold',
        cursor: 'pointer',
        fontSize: '16px'
    }
}

function App() {
    const [vehicles, setVehicles] = useState([])
    const [session, setSession] = useState(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)

    const [showAuth, setShowAuth] = useState(false)
    const [authMode, setAuthMode] = useState('login')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [authMessage, setAuthMessage] = useState('')

    const [showForm, setShowForm] = useState(false)
    const [selectedCategory, setSelectedCategory] = useState('All Vehicles')
    const [search, setSearch] = useState('')
    const [form, setForm] = useState(emptyForm)
    const [message, setMessage] = useState('')
    const [selectedPhotos, setSelectedPhotos] = useState({})

    useEffect(() => {
        let mounted = true

        async function start() {
            const { data, error } = await supabase.auth.getSession()

            if (mounted) {
                if (error) console.error(error)
                setSession(data?.session || null)
            }
        }

        start()

        const { data: authListener } =
            supabase.auth.onAuthStateChange((_event, newSession) => {
                setSession(newSession)
            })

        return () => {
            mounted = false
            authListener.subscription.unsubscribe()
        }
    }, [])

    async function loadVehicles() {
        setLoading(true)

        const { data, error } = await supabase
            .from('vehicles')
            .select('*')
            .order('created_at', { ascending: false })

        if (error) {
            setMessage('Vehicle loading error: ' + error.message)
        } else {
            setVehicles(data || [])
        }

        setLoading(false)
    }

    useEffect(() => {
        loadVehicles()
    }, [])

    async function handleAuth(e) {
        e.preventDefault()
        setAuthMessage('')

        if (password.length < 6) {
            setAuthMessage('Password kam se kam 6 characters ka hona chahiye.')
            return
        }

        try {
            let result

            if (authMode === 'register') {
                result = await supabase.auth.signUp({ email, password })
            } else {
                result = await supabase.auth.signInWithPassword({ email, password })
            }

            if (result.error) throw result.error

            if (authMode === 'register' && !result.data.session) {
                setAuthMessage('Registration successful! Email confirmation check karein.')
                return
            }

            setAuthMessage('Login successful!')
            setShowAuth(false)
            setEmail('')
            setPassword('')
        } catch (error) {
            setAuthMessage(error.message)
        }
    }

    async function handleLogout() {
        const { error } = await supabase.auth.signOut()

        if (error) {
            alert(error.message)
        } else {
            setShowForm(false)
            alert('Logout successful!')
        }
    }

    function updateForm(e) {
        const { name, value } = e.target

        setForm(previous => ({
            ...previous,
            [name]: value
        }))
    }

    function handlePhotos(e) {
        const files = Array.from(e.target.files || [])

        if (files.length + form.photo.length > 5) {
            alert('Maximum 5 photos upload kar sakte hain.')
            e.target.value = ''
            return
        }

        const validFiles = files.filter(file => file.type.startsWith('image/'))

        if (validFiles.length !== files.length) {
            alert('Sirf image files select karein.')
        }

        if (validFiles.some(file => file.size > 5 * 1024 * 1024)) {
            alert('Har photo maximum 5 MB ki honi chahiye.')
            e.target.value = ''
            return
        }

        setForm(previous => ({
            ...previous,
            photo: [...previous.photo, ...validFiles]
        }))

        e.target.value = ''
    }

    function removePhoto(index) {
        setForm(previous => ({
            ...previous,
            photo: previous.photo.filter((_, i) => i !== index)
        }))
    }

    async function handleSubmit(e) {
        e.preventDefault()
        setMessage('')

        if (!session) {
            setShowAuth(true)
            setMessage('Vehicle sell karne ke liye login karein.')
            return
        }

        if (!form.photo.length) {
            setMessage('Kam se kam ek vehicle photo upload karein.')
            return
        }

        setSaving(true)
        const uploadedPhotos = []

        try {
            for (const file of form.photo) {
                const extension = file.name.split('.').pop()
                const filePath =
                    `${session.user.id}/${Date.now()}-${crypto.randomUUID()}.${extension}`

                const { error: uploadError } = await supabase.storage
                    .from('vehicle-photos')
                    .upload(filePath, file, {
                        cacheControl: '3600',
                        upsert: false
                    })

                if (uploadError) throw uploadError

                const { data } = supabase.storage
                    .from('vehicle-photos')
                    .getPublicUrl(filePath)

                uploadedPhotos.push(data.publicUrl)
            }

            const vehicleData = {
                user_id: session.user.id,
                category: form.category,
                model: form.model.trim(),
                price: Number(form.price),
                year: Number(form.year),
                location: form.location.trim(),
                phone: form.phone.trim(),
                details: form.details.trim(),
                photos: uploadedPhotos
            }

            const { error } = await supabase
                .from('vehicles')
                .insert([vehicleData])

            if (error) throw error

            setForm(emptyForm)
            setShowForm(false)
            setMessage('Vehicle successfully listed!')
            await loadVehicles()
            window.scrollTo({ top: 0, behavior: 'smooth' })
        } catch (error) {
            setMessage('Upload error: ' + error.message)
        } finally {
            setSaving(false)
        }
    }

    async function deleteVehicle(vehicle) {
        if (!session || vehicle.user_id !== session.user.id) {
            alert('Aap sirf apni listing delete kar sakte hain.')
            return
        }

        if (!window.confirm('Kya aap ye vehicle delete karna chahte hain?')) {
            return
        }

        const { error } = await supabase
            .from('vehicles')
            .delete()
            .eq('id', vehicle.id)

        if (error) {
            alert(error.message)
        } else {
            setVehicles(previous =>
                previous.filter(item => item.id !== vehicle.id)
            )
        }
    }

    const filteredVehicles = vehicles.filter(vehicle => {
        const categoryMatch =
            selectedCategory === 'All Vehicles' ||
            vehicle.category === selectedCategory

        const searchMatch = [
            vehicle.model,
            vehicle.category,
            vehicle.location
        ].some(value =>
            String(value || '').toLowerCase().includes(search.toLowerCase())
        )

        return categoryMatch && searchMatch
    })

    return (
        <div style={styles.page}>
            <header style={styles.header}>
                <div style={styles.logo}>SHAMS MOTORS</div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {session ? (
                        <>
                            <span style={{ alignSelf: 'center', fontSize: '13px' }}>
                                {session.user.email}
                            </span>

                            <button
                                style={styles.button}
                                onClick={() => {
                                    setShowForm(true)
                                    window.scrollTo({ top: 0, behavior: 'smooth' })
                                }}
                            >
                                SELL VEHICLE
                            </button>

                            <button style={styles.button} onClick={handleLogout}>
                                LOGOUT
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                style={styles.button}
                                onClick={() => {
                                    setAuthMode('login')
                                    setAuthMessage('')
                                    setShowAuth(true)
                                }}
                            >
                                LOGIN
                            </button>

                            <button
                                style={styles.button}
                                onClick={() => {
                                    setAuthMode('register')
                                    setAuthMessage('')
                                    setShowAuth(true)
                                }}
                            >
                                REGISTER
                            </button>
                        </>
                    )}
                </div>
            </header>

            <section style={{
                background: 'linear-gradient(120deg,#10213b,#234b78)',
                color: 'white',
                padding: '65px 5%',
                textAlign: 'center'
            }}>
                <h1 style={{ fontSize: 'clamp(30px,5vw,48px)', margin: '0 0 15px' }}>
                    Find Your Perfect Vehicle
                </h1>

                <p style={{ fontSize: '18px', lineHeight: 1.6 }}>
                    Buy and sell all types of vehicles in India.
                </p>

                <button
                    style={{ ...styles.button, marginTop: '15px', padding: '15px 30px' }}
                    onClick={() => {
                        if (session) {
                            setShowForm(true)
                        } else {
                            setAuthMode('login')
                            setShowAuth(true)
                        }
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                >
                    SELL YOUR VEHICLE
                </button>
            </section>

            <main style={styles.container}>
                {message && (
                    <div style={{
                        ...styles.card,
                        color: message.toLowerCase().includes('error')
                            ? '#b42318'
                            : '#16733b'
                    }}>
                        {message}
                    </div>
                )}

                {showAuth && (
                    <section style={styles.card}>
                        <h2>{authMode === 'login' ? 'Login' : 'Create Account'}</h2>

                        <form onSubmit={handleAuth}>
                            <label>Email Address</label>
                            <input
                                style={styles.input}
                                type="email"
                                placeholder="Enter your email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                required
                            />

                            <label>Password</label>
                            <input
                                style={styles.input}
                                type="password"
                                placeholder="Enter password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                required
                                minLength="6"
                            />

                            <button style={styles.primary} type="submit">
                                {authMode === 'login' ? 'LOGIN' : 'REGISTER'}
                            </button>
                        </form>

                        {authMessage && (
                            <p style={{ color: '#b42318' }}>{authMessage}</p>
                        )}

                        <p>
                            {authMode === 'login'
                                ? "Don't have an account? "
                                : 'Already have an account? '}

                            <button
                                onClick={() => {
                                    setAuthMode(authMode === 'login' ? 'register' : 'login')
                                    setAuthMessage('')
                                }}
                                style={{
                                    border: 'none',
                                    background: 'none',
                                    color: '#1765b1',
                                    cursor: 'pointer',
                                    fontWeight: 'bold'
                                }}
                            >
                                {authMode === 'login' ? 'Register' : 'Login'}
                            </button>
                        </p>

                        <button
                            style={{ ...styles.button, background: '#ddd' }}
                            onClick={() => setShowAuth(false)}
                        >
                            CLOSE
                        </button>
                    </section>
                )}

                {showForm && (
                    <section style={styles.card}>
                        <h2>Sell Your Vehicle</h2>
                        <p>Fill in your vehicle details below.</p>

                        <form onSubmit={handleSubmit}>
                            <label>Vehicle Category</label>
                            <select
                                name="category"
                                value={form.category}
                                onChange={updateForm}
                                style={styles.input}
                            >
                                {categories.filter(c => c !== 'All Vehicles').map(c => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>

                            <label>Vehicle Name / Model</label>
                            <input
                                name="model"
                                value={form.model}
                                onChange={updateForm}
                                style={styles.input}
                                placeholder="Example: Hero Splendor"
                                required
                            />

                            <label>Selling Price (₹)</label>
                            <input
                                name="price"
                                type="number"
                                min="1"
                                value={form.price}
                                onChange={updateForm}
                                style={styles.input}
                                placeholder="Enter price"
                                required
                            />

                            <label>Manufacturing Year</label>
                            <input
                                name="year"
                                type="number"
                                min="1900"
                                max={new Date().getFullYear() + 1}
                                value={form.year}
                                onChange={updateForm}
                                style={styles.input}
                                placeholder="Example: 2022"
                                required
                            />

                            <label>Location / City</label>
                            <input
                                name="location"
                                value={form.location}
                                onChange={updateForm}
                                style={styles.input}
                                placeholder="Enter city"
                                required
                            />

                            <label>Mobile Number</label>
                            <input
                                name="phone"
                                type="tel"
                                value={form.phone}
                                onChange={updateForm}
                                style={styles.input}
                                placeholder="Enter contact number"
                                required
                            />

                            <label>Vehicle Details</label>
                            <textarea
                                name="details"
                                value={form.details}
                                onChange={updateForm}
                                style={{ ...styles.input, minHeight: '100px' }}
                                placeholder="Describe your vehicle..."
                            />

                            <label>Vehicle Photos (Maximum 5)</label>
                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handlePhotos}
                                style={styles.input}
                            />

                            <div style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '10px',
                                marginBottom: '15px'
                            }}>
                                {form.photo.map((file, index) => (
                                    <div key={`${file.name}-${index}`}>
                                        <img
                                            src={URL.createObjectURL(file)}
                                            alt="Vehicle preview"
                                            style={{
                                                width: '90px',
                                                height: '75px',
                                                objectFit: 'cover',
                                                borderRadius: '7px'
                                            }}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removePhoto(index)}
                                            style={{ display: 'block', cursor: 'pointer' }}
                                        >
                                            Remove
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <button
                                type="submit"
                                style={styles.primary}
                                disabled={saving}
                            >
                                {saving ? 'UPLOADING...' : 'SUBMIT VEHICLE'}
                            </button>
                        </form>

                        <button
                            style={{ ...styles.button, marginTop: '12px', background: '#ddd' }}
                            onClick={() => setShowForm(false)}
                        >
                            CANCEL
                        </button>
                    </section>
                )}

                <section style={styles.card}>
                    <h2 style={{ marginTop: 0 }}>Browse Categories</h2>

                    <div style={{
                        display: 'flex',
                        gap: '9px',
                        flexWrap: 'wrap'
                    }}>
                        {categories.map(category => (
                            <button
                                key={category}
                                onClick={() => setSelectedCategory(category)}
                                style={{
                                    padding: '10px 14px',
                                    border: '1px solid #d4d9e2',
                                    borderRadius: '20px',
                                    cursor: 'pointer',
                                    background: selectedCategory === category
                                        ? '#10213b'
                                        : 'white',
                                    color: selectedCategory === category
                                        ? 'white'
                                        : '#17243a'
                                }}
                            >
                                {category}
                            </button>
                        ))}
                    </div>
                </section>

                <section style={styles.card}>
                    <h2 style={{ marginTop: 0 }}>Available Vehicles</h2>

                    <input
                        style={styles.input}
                        placeholder="Search vehicle, model or city..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />

                    {loading ? (
                        <p>Loading vehicles...</p>
                    ) : filteredVehicles.length === 0 ? (
                        <p>No vehicles listed in this category yet.</p>
                    ) : (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))',
                            gap: '20px'
                        }}>
                            {filteredVehicles.map(vehicle => {
                                const photos = Array.isArray(vehicle.photos)
                                    ? vehicle.photos
                                    : vehicle.photos
                                        ? [vehicle.photos]
                                        : []

                                const activePhoto = selectedPhotos[vehicle.id] || 0

                                return (
                                    <article
                                        key={vehicle.id}
                                        style={{
                                            border: '1px solid #e0e4eb',
                                            borderRadius: '10px',
                                            overflow: 'hidden',
                                            background: 'white'
                                        }}
                                    >
                                        {photos.length > 0 ? (
                                            <>
                                                <img
                                                    src={photos[activePhoto] || photos[0]}
                                                    alt={vehicle.model}
                                                    style={{
                                                        width: '100%',
                                                        height: '190px',
                                                        objectFit: 'cover'
                                                    }}
                                                />

                                                {photos.length > 1 && (
                                                    <div style={{
                                                        display: 'flex',
                                                        gap: '7px',
                                                        padding: '9px',
                                                        overflowX: 'auto'
                                                    }}>
                                                        {photos.map((photo, index) => (
                                                            <button
                                                                type="button"
                                                                key={index}
                                                                onClick={() => setSelectedPhotos(previous => ({
                                                                    ...previous,
                                                                    [vehicle.id]: index
                                                                }))}
                                                                style={{
                                                                    padding: 0,
                                                                    border: activePhoto === index
                                                                        ? '3px solid #e6a52e'
                                                                        : '2px solid #ddd',
                                                                    borderRadius: '6px',
                                                                    flex: '0 0 58px',
                                                                    height: '48px',
                                                                    overflow: 'hidden',
                                                                    cursor: 'pointer'
                                                                }}
                                                            >
                                                                <img
                                                                    src={photo}
                                                                    alt={`Vehicle photo ${index + 1}`}
                                                                    style={{
                                                                        width: '100%',
                                                                        height: '100%',
                                                                        objectFit: 'cover'
                                                                    }}
                                                                />
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            <div style={{
                                                height: '190px',
                                                background: '#e9edf3',
                                                display: 'grid',
                                                placeItems: 'center'
                                            }}>
                                                Vehicle Photo
                                            </div>
                                        )}

                                        <div style={{ padding: '15px' }}>
                                            <h3 style={{ margin: '0 0 8px' }}>
                                                {vehicle.model}
                                            </h3>

                                            <h2 style={{ color: '#16733b', margin: '8px 0' }}>
                                                ₹{Number(vehicle.price).toLocaleString('en-IN')}
                                            </h2>

                                            <p>Category: {vehicle.category}</p>
                                            <p>Year: {vehicle.year}</p>
                                            <p>Location: {vehicle.location}</p>

                                            {vehicle.details && <p>{vehicle.details}</p>}

                                            <a
                                                href={`tel:${vehicle.phone}`}
                                                style={{
                                                    display: 'block',
                                                    textAlign: 'center',
                                                    padding: '12px',
                                                    background: '#10213b',
                                                    color: 'white',
                                                    textDecoration: 'none',
                                                    borderRadius: '7px',
                                                    marginTop: '12px'
                                                }}
                                            >
                                                CALL SELLER: {vehicle.phone}
                                            </a>

                                            <a
                                                href={`https://wa.me/91${String(vehicle.phone || '').replace(/\D/g, '').replace(/^91/, '')}?text=${encodeURIComponent(`Hello, I am interested in your ${vehicle.model}.`)}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                style={{
                                                    display: 'block',
                                                    background: '#25D366',
                                                    color: 'white',
                                                    padding: '12px',
                                                    textAlign: 'center',
                                                    textDecoration: 'none',
                                                    borderRadius: '7px',
                                                    marginTop: '10px'
                                                }}
                                            >
                                                💬 CHAT ON WHATSAPP
                                            </a>

                                            {session?.user?.id === vehicle.user_id && (
                                                <button
                                                    onClick={() => deleteVehicle(vehicle)}
                                                    style={{
                                                        ...styles.button,
                                                        background: '#c93636',
                                                        color: 'white',
                                                        width: '100%',
                                                        marginTop: '10px'
                                                    }}
                                                >
                                                    DELETE LISTING
                                                </button>
                                            )}
                                        </div>
                                    </article>
                                )
                            })}
                        </div>
                    )}
                </section>
            </main>

            <footer style={{
                marginTop: '40px',
                padding: '25px',
                background: '#10213b',
                color: 'white',
                textAlign: 'center'
            }}>
                <h3>SHAMS MOTORS</h3>
                <p>Buy and Sell Vehicles Across India</p>
                <p>© {new Date().getFullYear()} Shams Motors. All Rights Reserved.</p>
            </footer>
        </div>
    )
}

export default App
