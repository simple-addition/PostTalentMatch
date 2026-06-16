<template>
  <div ref="containerRef" style="width: 100%; height: 100%; min-height: 400px; position: relative">
    <div v-if="loading" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:#999">3D 拓扑加载中...</div>
  </div>
</template>

<script setup lang="ts">
/*
 * 3D 力导向拓扑网络
 * 节点规格: 统一缩小至原大小60%，避免拥挤
 * 配色: 商务专业低饱和色系
 * 连线: 主骨→一级=粗实线, 一级→二级=细实线, 悬浮提示关系描述
 */
import { ref, onMounted, watch, onUnmounted, nextTick } from "vue"
import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"
import { CSS2DRenderer, CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js"
import type { FishboneNode } from "../types"

const props = defineProps<{
  nodes: FishboneNode[]
  candidates?: any[]
  highlightNodeId?: string
  visible?: boolean
}>()
const emit = defineEmits<{ nodeClick: [node: FishboneNode] }>()
const containerRef = ref<HTMLDivElement>()
const loading = ref(true)

let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let renderer: THREE.WebGLRenderer | null = null
let labelRenderer: CSS2DRenderer | null = null
let controls: OrbitControls | null = null
let animFrameId: number | null = null
let raycaster: THREE.Raycaster | null = null
let mouse: THREE.Vector2 | null = null
let nodeDataMap: Map<string, FishboneNode> = new Map()

// 低饱和商务配色方案
const COLORS = {
  root: 0x8B1A1A,           // 深红 - 根主节点
  primary: [                 // 一级分支 - 低饱和浅色系
    0x7BA7C9,   // 浅蓝
    0xD4A36A,   // 浅橙
    0x8FB88F,   // 浅绿
    0xA88BB8,   // 浅紫
    0xC9B06A,   // 浅黄
  ],
  secondary: 0x9EA0A5,      // 灰 - 二级子节点基底
  running: 0xD4B84A,         // 黄 - 运行中
  completed: 0x7DB87D,       // 绿 - 完成
  linePrimary: 0x5A6A7A,    // 主骨→一级连线
  lineSecondary: 0x7A8A9A,  // 一级→二级连线
  candidate: [0x4361ee, 0xf72585, 0x7209b7, 0x4cc9f0, 0xe36414, 0x06d6a0],
}

const BRANCH_ORDER = ["目标企业深度研判", "岗位底层拆解", "企业人员&求职者画像", "简历全维度诊断", "面试全流程配套"]

function getNodeColor(node: FishboneNode, isPrimary: boolean, idx: number): number {
  if (node.id === "target" || node.id === "root") return COLORS.root
  if (isPrimary) return COLORS.primary[idx % COLORS.primary.length]
  if (node.id && node.id.startsWith("cand-")) {
    const ci = parseInt(node.id.replace("cand-", ""))
    return COLORS.candidate[ci % COLORS.candidate.length]
  }
  if (node.status === "completed") return COLORS.completed
  if (node.status === "running") return COLORS.running
  return COLORS.secondary
}

function getRadius(node: FishboneNode, isPrimary: boolean): number {
  if (node.id === "target" || node.id === "root") return 5
  if (isPrimary) return 3.5
  if (node.id && node.id.startsWith("cand-")) return 3
  return 2.5
}

function buildGraphData() {
  const items = props.nodes || []
  const graphNodes: { id: string; node: FishboneNode; isPrimary: boolean }[] = []
  const graphLinks: { source: string; target: string; type: "primary" | "secondary" }[] = []

  // 根节点
  graphNodes.push({ id: "root", node: { id: "root", title: "招聘岗位分析", branch: "", summary: "", category: "root" }, isPrimary: true })

  // 按 branch 分组
  const branchMap: Record<string, FishboneNode[]> = {}
  for (const n of items) {
    const key = n.branch || n.category || "其他"
    if (!branchMap[key]) branchMap[key] = []
    branchMap[key].push(n)
  }

  let primIdx = 0
  for (const branch of BRANCH_ORDER) {
    const branchItems = branchMap[branch]
    if (!branchItems || branchItems.length === 0) continue

    const centerId = "prim-" + branch
    graphNodes.push({ id: centerId, node: { id: centerId, title: branch, branch, summary: "", category: "primary" }, isPrimary: true })
    graphLinks.push({ source: "root", target: centerId, type: "primary" })

    for (const item of branchItems) {
      graphNodes.push({ id: item.id, node: item, isPrimary: false })
      graphLinks.push({ source: centerId, target: item.id, type: "secondary" })
    }
    primIdx++
  }

  // Add candidate nodes
  if (props.candidates && props.candidates.length > 0) {
    const candBranch = "企业人员&求职者画像"
    const centerId = "prim-candidates"
    // Check if this branch node already exists
    const exists = graphNodes.some(n => n.id === centerId)
    if (!exists) {
      graphNodes.push({ id: centerId, node: { id: centerId, title: "候选人分析", branch: candBranch, summary: "", category: "candidate" }, isPrimary: true })
      graphLinks.push({ source: "root", target: centerId, type: "primary" })
    }
    for (let ci = 0; ci < props.candidates.length; ci++) {
      const c = props.candidates[ci]
      const name = c.name || c.resumeFileName || ("候选人" + (ci + 1))
      const candId = "cand-" + ci
      graphNodes.push({ 
        id: candId, 
        node: { 
          id: candId, 
          title: name + " (" + (c.score || "-") + "分)", 
          branch: candBranch, 
          summary: "结论: " + (c.conclusion || "") + "\n优势: " + (c.strength || "") + "\n不足: " + (c.weakness || ""), 
          category: "candidate",
          score: c.score,
        }, 
        isPrimary: false 
      })
      graphLinks.push({ source: centerId, target: candId, type: "secondary" })
    }
  }

  return { graphNodes, graphLinks }
}

function initScene() {
  if (!containerRef.value) return
  const container = containerRef.value
  const width = container.clientWidth || 600
  const height = container.clientHeight || 400

  cleanupScene()

  scene = new THREE.Scene()
  scene.background = new THREE.Color(0x1C1C2A)  // 深色背景

  camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000)
  camera.position.set(25, 18, 30)
  camera.lookAt(0, 0, 0)

  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(width, height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  container.appendChild(renderer.domElement)

  labelRenderer = new CSS2DRenderer()
  labelRenderer.setSize(width, height)
  labelRenderer.domElement.style.position = "absolute"
  labelRenderer.domElement.style.top = "0"
  labelRenderer.domElement.style.left = "0"
  labelRenderer.domElement.style.pointerEvents = "none"
  container.appendChild(labelRenderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.rotateSpeed = 0.4
  controls.autoRotate = true
  controls.autoRotateSpeed = 0.6
  controls.target.set(0, 0, 0)

  raycaster = new THREE.Raycaster()
  mouse = new THREE.Vector2()

  // Lights
  const ambient = new THREE.AmbientLight(0x404066, 0.5)
  scene.add(ambient)
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.0)
  dirLight.position.set(10, 20, 10)
  scene.add(dirLight)
  const backLight = new THREE.DirectionalLight(0x8888bb, 0.4)
  backLight.position.set(-10, -5, -10)
  scene.add(backLight)

  // Grid
  const grid = new THREE.GridHelper(50, 15, 0x333355, 0x222244)
  grid.position.y = -10
  scene.add(grid)

  const { graphNodes, graphLinks } = buildGraphData()
  if (graphNodes.length === 0) { loading.value = false; return }

  // Force layout
  const positions: Record<string, THREE.Vector3> = {}
  const velocity: Record<string, THREE.Vector3> = {}
  const count = graphNodes.length
  for (let i = 0; i < count; i++) {
    const phi = Math.acos(-1 + (2 * i + 1) / count)
    const theta = Math.sqrt(count * Math.PI) * phi
    positions[graphNodes[i].id] = new THREE.Vector3(
      14 * Math.sin(phi) * Math.cos(theta),
      14 * Math.sin(phi) * Math.sin(theta),
      14 * Math.cos(phi)
    )
    velocity[graphNodes[i].id] = new THREE.Vector3(0, 0, 0)
  }

  for (let iter = 0; iter < 100; iter++) {
    const forces: Record<string, THREE.Vector3> = {}
    for (const id of Object.keys(positions)) forces[id] = new THREE.Vector3(0, 0, 0)
    const ids = Object.keys(positions)
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = positions[ids[i]], b = positions[ids[j]]
        const diff = new THREE.Vector3().copy(a).sub(b)
        const dist = Math.max(diff.length(), 1)
        const force = 60 / (dist * dist)
        diff.normalize().multiplyScalar(force)
        forces[ids[i]].add(diff); forces[ids[j]].sub(diff)
      }
    }
    for (const link of graphLinks) {
      const a = positions[link.source], b = positions[link.target]
      if (!a || !b) continue
      const diff = new THREE.Vector3().copy(b).sub(a)
      const dist = diff.length()
      const force = dist / 25
      diff.normalize().multiplyScalar(force)
      forces[link.source].add(diff); forces[link.target].sub(diff)
    }
    for (const id of ids) {
      const pos = positions[id]
      const toCenter = new THREE.Vector3().copy(pos).negate().multiplyScalar(0.008)
      forces[id].add(toCenter)
    }
    for (const id of ids) {
      velocity[id].add(forces[id]).multiplyScalar(0.5)
      positions[id].add(velocity[id])
    }
  }

  // Create mesh objects
  nodeDataMap = new Map()
  const meshMap: Record<string, THREE.Mesh> = {}
  const lineMap: Record<string, THREE.Line> = {}
  const lineLabels: CSS2DObject[] = []

  for (const gn of graphNodes) {
    const pos = positions[gn.id]
    if (!pos) continue

    const isRoot = gn.id === "root"
    const isPrimary = gn.isPrimary
    const color = getNodeColor(gn.node, isPrimary, 0)
    const radius = getRadius(gn.node, isPrimary)

    const geo = new THREE.SphereGeometry(radius, 20, 20)
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.15,
      roughness: 0.3,
      emissive: isRoot ? 0x8B1A1A : (isPrimary ? color : 0x000000),
      emissiveIntensity: isRoot ? 0.2 : (isPrimary ? 0.05 : 0),
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.copy(pos)
    mesh.userData = { nodeId: gn.id }
    scene.add(mesh)
    meshMap[gn.id] = mesh
    nodeDataMap.set(gn.id, gn.node)

    // Label
    const div = document.createElement("div")
    const labelText = isRoot ? "招聘岗位\n深度分析"
      : gn.node.title.length > 8 ? gn.node.title.substring(0, 8) + ".." : gn.node.title
    div.textContent = labelText
    div.style.color = "#333"
    div.style.fontSize = isRoot ? "12px" : "10px"
    div.style.fontWeight = isRoot ? "700" : "400"
    div.style.backgroundColor = isRoot ? "rgba(139,26,26,0.85)" : "rgba(255,255,255,0.85)"
    div.style.padding = "2px 6px"
    div.style.borderRadius = "3px"
    div.style.border = "2px solid " + new THREE.Color(color).getStyle()
    div.style.whiteSpace = "nowrap"
    div.style.pointerEvents = "auto"
    div.style.cursor = "pointer"
    div.dataset.nodeId = gn.id

    if (!isRoot) {
      div.addEventListener("click", () => {
        const nd = nodeDataMap.get(gn.id)
        if (nd) emit("nodeClick", nd)
      })
    }

    const label = new CSS2DObject(div)
    label.position.set(pos.x, pos.y - radius - 1.5, pos.z)
    scene.add(label)
  }

  // Create links
  for (const link of graphLinks) {
    const p1 = positions[link.source], p2 = positions[link.target]
    if (!p1 || !p2) continue

    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5)
    mid.y += 1.5
    const points: THREE.Vector3[] = [p1, mid, p2]
    const curve = new THREE.CatmullRomCurve3(points)
    const curvePts = curve.getPoints(16)

    const isPrimary = link.type === "primary"
    const geo = new THREE.BufferGeometry().setFromPoints(curvePts)
    const mat = new THREE.LineBasicMaterial({
      color: isPrimary ? COLORS.linePrimary : COLORS.lineSecondary,
      transparent: true,
      opacity: isPrimary ? 0.6 : 0.3,
      linewidth: isPrimary ? 2 : 1,
    })
    const line = new THREE.Line(geo, mat)
    scene.add(line)

    // Connection hover label
    const labelDiv = document.createElement("div")
    labelDiv.textContent = isPrimary ? "模块从属关系" : "子节点从属关系"
    labelDiv.style.fontSize = "9px"
    labelDiv.style.color = "rgba(100,100,120,0.8)"
    labelDiv.style.backgroundColor = "rgba(255,255,255,0.7)"
    labelDiv.style.padding = "1px 4px"
    labelDiv.style.borderRadius = "2px"
    labelDiv.style.pointerEvents = "none"
    labelDiv.style.transition = "opacity 0.3s"
    labelDiv.style.opacity = "0"

    const label = new CSS2DObject(labelDiv)
    label.position.copy(mid)
    label.position.y += 0.5
    scene.add(label)
    lineLabels.push(label)
    lineMap[link.source + "->" + link.target] = line
  }

  // Mouse hover for connection labels
  renderer.domElement.addEventListener("mousemove", (event) => {
    if (!mouse || !raycaster || !camera || !scene) return
    const rect = renderer.domElement.getBoundingClientRect()
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(mouse, camera)

    const intersects = raycaster.intersectObjects(Object.values(meshMap))
    const hoveredId = intersects.length > 0 ? intersects[0].object.userData.nodeId : null
    const labelNodeId = hoveredId ? (graphLinks.find(l => l.target === hoveredId)?.target || null) : null

    // Show/hide connection labels based on hover
    for (let i = 0; i < lineLabels.length; i++) {
      lineLabels[i].element.style.opacity = labelNodeId ? "1" : "0"
    }
  })

  loading.value = false

  function animate() {
    animFrameId = requestAnimationFrame(animate)
    if (controls) controls.update()
    if (renderer && scene && camera) renderer.render(scene, camera)
    if (labelRenderer && scene && camera) labelRenderer.render(scene, camera)
  }
  animate()
}

function cleanupScene() {
  if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = null }
  if (renderer && containerRef.value) { containerRef.value.removeChild(renderer.domElement); renderer.dispose(); renderer = null }
  if (labelRenderer && containerRef.value) { containerRef.value.removeChild(labelRenderer.domElement); labelRenderer = null }
  if (controls) { controls.dispose(); controls = null }
  scene = null; camera = null; nodeDataMap = new Map()
}

onMounted(() => { nextTick(() => setTimeout(() => initScene(), 200)) })
watch(() => props.visible, (v) => { if (v) nextTick(() => setTimeout(() => initScene(), 200)) })
watch(() => props.nodes, () => { nextTick(() => setTimeout(() => initScene(), 200)) }, { deep: true })
onUnmounted(() => cleanupScene())
</script>
