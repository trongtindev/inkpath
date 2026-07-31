pub const MM_S_TO_MM_MIN_FACTOR: f64 = 60.0;

pub fn format_coord(value: f64, precision: usize) -> String {
    format!("{:.*}", precision, value)
}

pub fn mm_s_to_mm_min(mm_s: f64) -> f64 {
    mm_s * MM_S_TO_MM_MIN_FACTOR
}

pub fn format_feed(mm_min: f64) -> String {
    format!(" F{}", mm_min.round() as u32)
}
