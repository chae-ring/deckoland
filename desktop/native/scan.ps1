# Reads what is on the desktop right now: icon positions (names + rectangles), visible window
# rectangles, and the taskbar. Read-only. Prints one JSON object. Coordinates are physical pixels.
param([uint32]$SkipPid = 0, [switch]$Loop, [int]$Seconds = 2)
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public static class DeckoScan {
  delegate bool EnumProc(IntPtr h, IntPtr l);
  [StructLayout(LayoutKind.Sequential)] struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] struct POINT { public int X, Y; }
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindow(string c, string t);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr p, IntPtr a, string c, string t);
  [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr h, int m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h, ref POINT p);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint a, bool i, uint pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32.dll")] static extern IntPtr VirtualAllocEx(IntPtr p, IntPtr a, uint s, uint t, uint pr);
  [DllImport("kernel32.dll")] static extern bool VirtualFreeEx(IntPtr p, IntPtr a, uint s, uint t);
  [DllImport("kernel32.dll")] static extern bool ReadProcessMemory(IntPtr p, IntPtr a, byte[] b, int s, out int r);
  [DllImport("kernel32.dll")] static extern bool WriteProcessMemory(IntPtr p, IntPtr a, byte[] b, int s, out int r);
  [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr v);
  public static void Aware() { try { SetProcessDpiAwarenessContext((IntPtr)(-4)); } catch { } }
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int s);

  static string Esc(string s) { return s.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\r", " ").Replace("\n", " "); }

  static IntPtr FindListView() {
    IntPtr prog = FindWindow("Progman", null);
    IntPtr view = FindWindowEx(prog, IntPtr.Zero, "SHELLDLL_DefView", null);
    if (view == IntPtr.Zero) {
      IntPtr w = IntPtr.Zero;
      while ((w = FindWindowEx(IntPtr.Zero, w, "WorkerW", null)) != IntPtr.Zero) {
        view = FindWindowEx(w, IntPtr.Zero, "SHELLDLL_DefView", null);
        if (view != IntPtr.Zero) break;
      }
    }
    return view == IntPtr.Zero ? IntPtr.Zero : FindWindowEx(view, IntPtr.Zero, "SysListView32", null);
  }

  public static string Icons() {
    var sb = new StringBuilder("[");
    IntPtr lv = FindListView();
    if (lv == IntPtr.Zero) return "[]";
    uint pid; GetWindowThreadProcessId(lv, out pid);
    IntPtr proc = OpenProcess(0x0008 | 0x0010 | 0x0020, false, pid); // VM_OPERATION | VM_READ | VM_WRITE
    if (proc == IntPtr.Zero) return "[]";
    IntPtr mem = VirtualAllocEx(proc, IntPtr.Zero, 4096, 0x1000 | 0x2000, 0x04);
    try {
      int count = (int)SendMessage(lv, 0x1004, IntPtr.Zero, IntPtr.Zero); // LVM_GETITEMCOUNT
      POINT origin = new POINT(); ClientToScreen(lv, ref origin);
      bool first = true;
      for (int i = 0; i < count && i < 200; i++) {
        int wrote, read;
        // Bounds rectangle of the icon plus its label.
        byte[] rect = new byte[16];
        WriteProcessMemory(proc, mem, rect, 16, out wrote);
        SendMessage(lv, 0x100E, (IntPtr)i, mem); // LVM_GETITEMRECT, LVIR_BOUNDS = 0
        ReadProcessMemory(proc, mem, rect, 16, out read);
        int l = BitConverter.ToInt32(rect, 0), t = BitConverter.ToInt32(rect, 4), r = BitConverter.ToInt32(rect, 8), b = BitConverter.ToInt32(rect, 12);
        // Item text (LVITEMW is 88 bytes on x64; the text buffer follows it).
        byte[] item = new byte[88];
        BitConverter.GetBytes(0x0001).CopyTo(item, 0);            // mask = LVIF_TEXT
        BitConverter.GetBytes(i).CopyTo(item, 4);
        BitConverter.GetBytes((long)(mem.ToInt64() + 128)).CopyTo(item, 24); // pszText
        BitConverter.GetBytes(260).CopyTo(item, 32);               // cchTextMax
        WriteProcessMemory(proc, mem, item, 88, out wrote);
        SendMessage(lv, 0x1073, (IntPtr)i, mem);                   // LVM_GETITEMTEXTW
        byte[] text = new byte[520];
        ReadProcessMemory(proc, (IntPtr)(mem.ToInt64() + 128), text, 520, out read);
        string name = Encoding.Unicode.GetString(text); int z = name.IndexOf('\0'); if (z >= 0) name = name.Substring(0, z);
        if (!first) sb.Append(","); first = false;
        sb.AppendFormat("{{\"name\":\"{0}\",\"x\":{1},\"y\":{2},\"w\":{3},\"h\":{4}}}", Esc(name), l + origin.X, t + origin.Y, r - l, b - t);
      }
    } finally {
      VirtualFreeEx(proc, mem, 0, 0x8000);
      CloseHandle(proc);
    }
    return sb.Append("]").ToString();
  }

  public static string Windows(uint skipPid) {
    var sb = new StringBuilder("["); bool first = true;
    EnumWindows((h, l) => {
      if (!IsWindowVisible(h) || IsIconic(h)) return true;
      int cloaked; DwmGetWindowAttribute(h, 14, out cloaked, 4);
      if (cloaked != 0) return true;
      if ((GetWindowLong(h, -20) & 0x80) != 0) return true; // tool windows
      var cls = new StringBuilder(64); GetClassName(h, cls, 64);
      string c = cls.ToString();
      if (c == "Progman" || c == "WorkerW" || c == "Shell_TrayWnd" || c == "Shell_SecondaryTrayWnd") return true;
      var tx = new StringBuilder(160); GetWindowText(h, tx, 160);
      if (tx.Length == 0) return true;
      uint pid; GetWindowThreadProcessId(h, out pid); if (pid == skipPid) return true;
      RECT r; if (!GetWindowRect(h, out r)) return true;
      if (r.R - r.L < 80 || r.B - r.T < 40) return true;
      if (!first) sb.Append(","); first = false;
      sb.AppendFormat("{{\"title\":\"{0}\",\"x\":{1},\"y\":{2},\"w\":{3},\"h\":{4}}}", Esc(tx.ToString()), r.L, r.T, r.R - r.L, r.B - r.T);
      return true;
    }, IntPtr.Zero);
    return sb.Append("]").ToString();
  }

  public static string Taskbar() {
    IntPtr h = FindWindow("Shell_TrayWnd", null); RECT r;
    if (h == IntPtr.Zero || !GetWindowRect(h, out r)) return "null";
    return string.Format("{{\"x\":{0},\"y\":{1},\"w\":{2},\"h\":{3}}}", r.L, r.T, r.R - r.L, r.B - r.T);
  }
}
'@
[DeckoScan]::Aware()
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
do {
  try {
    $out = '{"icons":' + [DeckoScan]::Icons() + ',"windows":' + [DeckoScan]::Windows($SkipPid) + ',"taskbar":' + [DeckoScan]::Taskbar() + '}'
    [Console]::Out.WriteLine($out)
    [Console]::Out.Flush()
  } catch { }
  if ($Loop) { Start-Sleep -Seconds $Seconds }
} while ($Loop)
