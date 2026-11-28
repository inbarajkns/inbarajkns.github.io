/* Indira Furnish — site configuration. Edit values here only. */
window.IF_CONFIG = {
  brand: 'Indira Furnish',
  tagline: 'Steel & Wood Furniture · Interiors · Since 1988',
  // Product catalogue database (Supabase project ddovhxyduwjrchturqdq). Public, read-only key.
  supabaseUrl: 'https://ddovhxyduwjrchturqdq.supabase.co',
  supabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRkb3ZoeHlkdXdqcmNodHVycWRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE1MTEzMjYsImV4cCI6MjA4NzA4NzMyNn0.KL56_9wBZe-SvdEu9gFmGhDoHKMSIdWM_IqQvQgt6IU',
  imageBucket: 'product-images',
  // WhatsApp number with country code, digits only, e.g. '919876543210'.
  // Leave empty and WhatsApp opens with the message but lets the customer pick the chat.
  whatsapp: '917402720083',
  phone: '+91 74027 20083',
  email: 'indirafurnish@gmail.com',
  showrooms: [
    { name: 'Perundurai Showroom', area: '377/2, Near Four Road, Erode – Perundurai Road, Perundurai 638052', hours: 'Open every day · 9:00 AM – 9:00 PM', size: '5,000 sq. ft', since: 2002,
      map: 'https://www.google.com/maps/search/?api=1&query=Indira+Steel+Furniture+377%2F2+Near+Four+Road+Erode+Perundurai+Road+638052' },
    { name: 'Vengamedu Showroom', area: '35/1, Vengamedu, Perundurai 638052', hours: 'Open every day · 9:30 AM – 8:30 PM', size: '6,000 sq. ft', since: 2021,
      map: 'https://www.google.com/maps/search/?api=1&query=Indira+steel+%26+wooden+furniture+35%2F1+Vengamedu+Perundurai+638052' },
    { name: 'Chennimalai Showroom', area: 'Attavanai Pidariyur, Chennimalai 638051', hours: 'Open every day · 9:00 AM – 9:00 PM', size: 'Furniture & Interiors', since: 2024,
      map: 'https://www.google.com/maps/search/?api=1&query=Indira+Steel+Furniture+%26+Interiors+Chennimalai+Attavanai+Pidariyur+638051' }
  ],
  factory: { name: 'Factory', area: '1/1, Indira Nagar, Perundurai 638052' },
  instagram: 'https://www.instagram.com/indirasteelfurniture/',
  googleReviewUrl: 'https://share.google/P51h3Y4u9UkNR9t4i',
  iomUrl: '/iom/',
  // IOM (orders) database — used only by the public Track Order page through the track_order() function.
  iomSupabaseUrl: 'https://cwoanknzbeoqnswtcgfh.supabase.co',
  iomSupabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN3b2Fua256YmVvcW5zd3RjZ2ZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE2ODI1NjQsImV4cCI6MjA4NzI1ODU2NH0.RKMDsE7uMlo4d5UU-0UfGqIQsguctjHAmbX2MbVZqBI',
  pageSize: 24
};
