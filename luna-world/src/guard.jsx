import { Component } from 'react';
import { T } from './lang.jsx';
// 裝置不支援 WebGL 時顯示文字，其他功能照常使用
export class Guard extends Component {
  state = {};
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch(e) { console.error(e); this.props.onFail?.(); }
  render() { return this.state.bad ? <p className="nogl">{this.props.text ? <T {...this.props.text} /> : <T zh="這台裝置無法顯示 3D 畫面，仍可用下方按鈕進入各區。" id="Perangkat ini tidak bisa menampilkan 3D. Kamu tetap bisa masuk lewat tombol di bawah." />}</p> : this.props.children; }
}
