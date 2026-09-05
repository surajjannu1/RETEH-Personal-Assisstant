import subprocess
import platform
import logging
from typing import Dict, Any, Optional
from apps.runtime.agents.base import BaseAgent

logger = logging.getLogger("NotificationAgent")

class NotificationAgent(BaseAgent):
    @property
    def agent_name(self) -> str:
        return "notification"

    def send_os_notification(self, title: str, message: str) -> bool:
        """Send native Windows OS desktop notification via PowerShell Toast/BalloonTip"""
        if platform.system().lower() == "windows":
            try:
                ps_script = f'''
                [void] [System.Reflection.Assembly]::LoadWithPartialName("System.Windows.Forms")
                $icon = New-Object System.Windows.Forms.NotifyIcon
                $icon.Icon = [System.Drawing.SystemIcons]::Information
                $icon.BalloonTipIcon = [System.Windows.Forms.ToolTipIcon]::Info
                $icon.BalloonTipTitle = "{title.replace('"', '`"')}"
                $icon.BalloonTipText = "{message.replace('"', '`"')}"
                $icon.Visible = $True
                $icon.ShowBalloonTip(5000)
                Start-Sleep -m 500
                $icon.Dispose()
                '''
                subprocess.Popen(["powershell", "-NoProfile", "-Command", ps_script], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                return True
            except Exception as e:
                logger.warning(f"Failed to trigger Windows toast notification: {e}")
                return False
        return False

    async def execute_task(self, task_description: str, context: Dict[str, Any] | None = None) -> Dict[str, Any]:
        context = context or {}
        title = context.get("title", "RETEH AI Agent Alert")
        message = task_description or "Scheduled system notification triggered."
        
        # Trigger native desktop toast notification
        os_sent = self.send_os_notification(title, message)

        return {
            "agent": self.agent_name,
            "status": "success",
            "title": title,
            "message": message,
            "os_desktop_notification_sent": os_sent,
            "notification": f"Notification Agent dispatched alert: '{message}'"
        }

notification_agent = NotificationAgent()
