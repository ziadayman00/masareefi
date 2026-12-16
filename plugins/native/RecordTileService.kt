package __PACKAGE__

import android.app.PendingIntent
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

/**
 * تايل في الـ Quick Settings: دوسة واحدة تفتح شاشة الاستماع على طول.
 */
class RecordTileService : TileService() {

  override fun onStartListening() {
    super.onStartListening()
    val tile = qsTile ?: return
    tile.state = Tile.STATE_INACTIVE
    tile.label = "سجّل مصروف"
    tile.updateTile()
  }

  private fun voiceIntent(): Intent {
    val i = Intent(this, MainActivity::class.java)
    i.action = Intent.ACTION_VIEW
    i.data = Uri.parse("masareefi://voice")
    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    return i
  }

  override fun onClick() {
    super.onClick()
    val intent = voiceIntent()
    if (Build.VERSION.SDK_INT >= 34) {
      val pending = PendingIntent.getActivity(
        this, 0, intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
      startActivityAndCollapse(pending)
    } else {
      @Suppress("DEPRECATION")
      startActivityAndCollapse(intent)
    }
  }
}
