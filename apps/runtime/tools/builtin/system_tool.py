import time
import platform
import psutil
from apps.runtime.tools.execution import ToolResult

class SystemTools:
    """Safe system diagnostic tool providing OS, Processor, Memory, and Storage telemetry"""

    @staticmethod
    def get_system_info() -> ToolResult:
        start_time = time.time()
        try:
            mem = psutil.virtual_memory()
            disk = psutil.disk_usage("/")
            uname = platform.uname()

            info = {
                "os": platform.system(),
                "os_release": platform.release(),
                "os_version": platform.version(),
                "architecture": platform.machine(),
                "processor_name": platform.processor() or uname.processor or "Unknown Processor",
                "processor_model": uname.processor or platform.processor() or "Generic Processor",
                "cpu_count": psutil.cpu_count(logical=True),
                "physical_cpu_cores": psutil.cpu_count(logical=False) or psutil.cpu_count(logical=True),
                "logical_cpu_cores": psutil.cpu_count(logical=True),
                "cpu_usage_percent": psutil.cpu_percent(interval=0.1),
                "memory_total_gb": round(mem.total / (1024**3), 2),
                "memory_available_gb": round(mem.available / (1024**3), 2),
                "disk_total_gb": round(disk.total / (1024**3), 2),
                "disk_free_gb": round(disk.free / (1024**3), 2),
                "python_version": platform.python_version()
            }
            elapsed = (time.time() - start_time) * 1000
            return ToolResult(tool="system.info", status="success", output=info, duration_ms=elapsed)
        except Exception as e:
            return ToolResult(tool="system.info", status="error", error=f"System info error: {str(e)}")
