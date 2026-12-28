# librsvg (sistemde kurulu) + cairo ile SVG -> PNG; ctypes, ek paket yok.
import ctypes, sys
rsvg = ctypes.CDLL("librsvg-2.so.2"); cairo = ctypes.CDLL("libcairo.so.2"); gobj = ctypes.CDLL("libgobject-2.0.so.0")
class Rect(ctypes.Structure): _fields_ = [("x", ctypes.c_double), ("y", ctypes.c_double), ("width", ctypes.c_double), ("height", ctypes.c_double)]
rsvg.rsvg_handle_new_from_data.restype = ctypes.c_void_p
rsvg.rsvg_handle_new_from_data.argtypes = [ctypes.c_char_p, ctypes.c_size_t, ctypes.c_void_p]
rsvg.rsvg_handle_render_document.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.POINTER(Rect), ctypes.c_void_p]
cairo.cairo_image_surface_create.restype = ctypes.c_void_p
cairo.cairo_image_surface_create.argtypes = [ctypes.c_int, ctypes.c_int, ctypes.c_int]
cairo.cairo_create.restype = ctypes.c_void_p; cairo.cairo_create.argtypes = [ctypes.c_void_p]
cairo.cairo_surface_write_to_png.argtypes = [ctypes.c_void_p, ctypes.c_char_p]
cairo.cairo_destroy.argtypes = [ctypes.c_void_p]; cairo.cairo_surface_destroy.argtypes = [ctypes.c_void_p]
gobj.g_object_unref.argtypes = [ctypes.c_void_p]

def render(svg_bytes, out, w, h):
    err = ctypes.c_void_p()
    hnd = rsvg.rsvg_handle_new_from_data(svg_bytes, len(svg_bytes), ctypes.byref(err))
    if not hnd: raise SystemExit("SVG okunamadı")
    s = cairo.cairo_image_surface_create(0, w, h); cr = cairo.cairo_create(s)
    r = Rect(0, 0, w, h)
    if not rsvg.rsvg_handle_render_document(hnd, cr, ctypes.byref(r), None): raise SystemExit("çizilemedi")
    cairo.cairo_surface_write_to_png(s, out.encode())
    cairo.cairo_destroy(cr); cairo.cairo_surface_destroy(s); gobj.g_object_unref(hnd)

if __name__ == "__main__":
    src, out, w, h = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
    render(open(src, "rb").read(), out, w, h)
