-- TableCheck Seed Data (Knowledge Park & City Coffee Hubs)

insert into public.cafes (id, name, neighborhood, qr_code_slug, location, geofence_radius_m)
values
  (
    '11111111-1111-1111-1111-111111111101',
    'Bean & Bracket Roastery',
    'Knowledge Park III',
    'TC-KP3-BEAN',
    st_setsrid(st_makepoint(77.4977, 28.4744), 4326)::geography,
    100
  ),
  (
    '11111111-1111-1111-1111-111111111102',
    'Third Wave Student Hub',
    'Knowledge Park II',
    'TC-KP2-WAVE',
    st_setsrid(st_makepoint(77.4992, 28.4731), 4326)::geography,
    100
  ),
  (
    '11111111-1111-1111-1111-111111111103',
    'velvet.grind Espresso Bar',
    'Connaught Place',
    'TC-CP-VELVET',
    st_setsrid(st_makepoint(77.2167, 28.6315), 4326)::geography,
    100
  )
on conflict (qr_code_slug) do nothing;
