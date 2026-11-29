# Writes the widget layouts twice: right-to-left for Arabic and left-to-right for English.
import os
OUT=os.path.join(os.path.dirname(__file__),'..','res','layout')
NS='xmlns:android="http://schemas.android.com/apk/res/android"'
def tv(id,size,color,bold=False,lines=1,extra=''):
    return (f'<TextView android:id="@+id/{id}" android:layout_width="match_parent" android:layout_height="wrap_content" android:textSize="{size}sp" '
            f'android:textColor="@color/{color}" {"android:textStyle=\"bold\" " if bold else ""}android:maxLines="{lines}" android:ellipsize="end" android:textAlignment="viewStart" {extra}/>')
def head(title_id,sub_id):
    return f'''<LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal" android:gravity="center_vertical">
        <ImageView android:id="@+id/w_ring" android:layout_width="44dp" android:layout_height="44dp" />
        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical" android:layout_marginStart="10dp">
            {tv(title_id,'13','w_muted')}
            {tv(sub_id,'14','w_ink',True)}
        </LinearLayout>
        <TextView android:id="@+id/w_app" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textSize="13sp" android:textStyle="bold" android:textColor="@color/w_acc" android:layout_marginStart="8dp" />
    </LinearLayout>'''
def done_block(mt='12dp'):
    return f'''<LinearLayout android:id="@+id/w_done" android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal" android:gravity="center_vertical"
        android:background="@drawable/w_soft" android:padding="12dp" android:layout_marginTop="{mt}" android:visibility="gone">
        <ImageView android:layout_width="26dp" android:layout_height="26dp" android:src="@drawable/ic_wcheck_acc" />
        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical" android:layout_marginStart="12dp">
            {tv('w_done_t','16','w_ink',True,2)}
            {tv('w_done_s','13','w_muted',False,2)}
        </LinearLayout>
    </LinearLayout>'''
def small(d):
    return f'''<?xml version="1.0" encoding="utf-8"?>
<LinearLayout {NS} android:id="@+id/w_root" android:layout_width="match_parent" android:layout_height="match_parent"
    android:orientation="vertical" android:padding="14dp" android:background="@drawable/widget_bg" android:layoutDirection="{d}">
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal" android:gravity="top">
        <ImageView android:id="@+id/w_ring" android:layout_width="44dp" android:layout_height="44dp" />
        <FrameLayout android:layout_width="0dp" android:layout_height="1dp" android:layout_weight="1" />
        <TextView android:id="@+id/w_time" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textSize="13sp" android:textStyle="bold" android:textColor="@color/w_acc" android:maxLines="1" />
    </LinearLayout>
    <FrameLayout android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" />
    <ImageView android:id="@+id/w_done_ic" android:layout_width="30dp" android:layout_height="30dp" android:src="@drawable/ic_wcheck_acc" android:visibility="gone" />
    {tv('w_name','18','w_ink',True,2)}
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal" android:gravity="bottom" android:layout_marginTop="2dp">
        <TextView android:id="@+id/w_sub" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:textSize="13sp" android:textColor="@color/w_muted" android:maxLines="2" android:ellipsize="end" android:textAlignment="viewStart" />
        <FrameLayout android:id="@+id/w_check" android:layout_width="40dp" android:layout_height="40dp" android:background="@drawable/w_circle" android:layout_marginStart="6dp">
            <ImageView android:id="@+id/w_check_ic" android:layout_width="20dp" android:layout_height="20dp" android:layout_gravity="center" android:src="@drawable/ic_wcheck_btn" />
        </FrameLayout>
    </LinearLayout>
</LinearLayout>
'''
def medium(d):
    return f'''<?xml version="1.0" encoding="utf-8"?>
<LinearLayout {NS} android:id="@+id/w_root" android:layout_width="match_parent" android:layout_height="match_parent"
    android:orientation="vertical" android:padding="14dp" android:background="@drawable/widget_bg" android:layoutDirection="{d}">
    {head('w_date','w_left')}
    <FrameLayout android:id="@+id/w_div" android:layout_width="match_parent" android:layout_height="1dp" android:layout_marginTop="12dp" android:background="@drawable/w_line" />
    <LinearLayout android:id="@+id/w_body" android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal" android:gravity="center_vertical" android:layout_marginTop="10dp">
        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical">
            {tv('w_label','13','w_acc',True)}
            {tv('w_name','18','w_ink',True)}
            {tv('w_sub','13','w_muted')}
        </LinearLayout>
        <LinearLayout android:id="@+id/w_btn" android:layout_width="wrap_content" android:layout_height="40dp" android:orientation="horizontal" android:gravity="center"
            android:background="@drawable/w_btn" android:paddingStart="14dp" android:paddingEnd="16dp" android:layout_marginStart="10dp">
            <ImageView android:id="@+id/w_btn_ic" android:layout_width="18dp" android:layout_height="18dp" android:src="@drawable/ic_wcheck_btn" />
            <TextView android:id="@+id/w_btn_t" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textSize="15sp" android:textStyle="bold" android:textColor="@color/w_btnink" android:layout_marginStart="6dp" android:maxLines="1" />
        </LinearLayout>
    </LinearLayout>
    {done_block()}
</LinearLayout>
'''
def row(i):
    div='' if i==0 else f'<FrameLayout android:id="@+id/w_d{i}" android:layout_width="match_parent" android:layout_height="1dp" android:background="@drawable/w_line" />'
    return f'''{div}
    <LinearLayout android:id="@+id/w_r{i}" android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal" android:gravity="center_vertical" android:paddingTop="8dp" android:paddingBottom="8dp">
        <TextView android:id="@+id/w_r{i}_t" android:layout_width="58dp" android:layout_height="wrap_content" android:textSize="13sp" android:textStyle="bold" android:textColor="@color/w_muted" android:maxLines="1" android:textAlignment="viewStart" />
        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical">
            {tv(f'w_r{i}_n','15','w_ink',True)}
            {tv(f'w_r{i}_s','12','w_muted')}
        </LinearLayout>
        <FrameLayout android:id="@+id/w_r{i}_c" android:layout_width="36dp" android:layout_height="36dp" android:background="@drawable/w_circle_line" android:layout_marginStart="8dp">
            <ImageView android:id="@+id/w_r{i}_ci" android:layout_width="18dp" android:layout_height="18dp" android:layout_gravity="center" android:src="@drawable/ic_wcheck_acc" />
        </FrameLayout>
    </LinearLayout>'''
def large(d):
    return f'''<?xml version="1.0" encoding="utf-8"?>
<LinearLayout {NS} android:id="@+id/w_root" android:layout_width="match_parent" android:layout_height="match_parent"
    android:orientation="vertical" android:padding="14dp" android:background="@drawable/widget_bg" android:layoutDirection="{d}">
    {head('w_left','w_date')}
    <LinearLayout android:id="@+id/w_rows" android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical" android:layout_marginTop="6dp">
    {''.join(row(i) for i in range(4))}
    </LinearLayout>
    {done_block()}
    <FrameLayout android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" />
    <TextView android:id="@+id/w_more" android:layout_width="match_parent" android:layout_height="wrap_content" android:textSize="12sp" android:textColor="@color/w_muted" android:gravity="center" android:maxLines="1" />
</LinearLayout>
'''
for name,fn in [('widget_small',small),('widget_medium',medium),('widget_large',large)]:
    open(os.path.join(OUT,name+'.xml'),'w').write(fn('rtl'))
    open(os.path.join(OUT,name+'_en.xml'),'w').write(fn('ltr'))
print('ok')
