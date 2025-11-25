/**
 * 项目可视化组件
 * 在 3D 场景中显示生成的数据库设计项目
 */

import React, { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Box, Sphere, Html } from '@react-three/drei';
import * as THREE from 'three';
import type { Project, ERModel, DatabaseSchema } from '../types/api';

interface ProjectVisualizationProps {
  projectData?: {
    project: Project;
    erModel: ERModel;
    databaseSchema: DatabaseSchema;
  };
  position?: [number, number, number];
  visible?: boolean;
}

export const ProjectVisualization: React.FC<ProjectVisualizationProps> = ({
  projectData,
  position = [0, 0, 0],
  visible = true,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const [hoveredEntity, setHoveredEntity] = useState<string | null>(null);

  // 生成实体节点的位置
  const entityPositions = useMemo(() => {
    if (!projectData?.erModel?.entities) return [];

    const entities = projectData.erModel.entities;
    const radius = 3;
    const positions: Array<{ entity: any; position: [number, number, number] }> = [];

    entities.forEach((entity, index) => {
      const angle = (index / entities.length) * Math.PI * 2;
      positions.push({
        entity,
        position: [
          Math.cos(angle) * radius,
          (Math.random() - 0.5) * 2,
          Math.sin(angle) * radius,
        ] as [number, number, number],
      });
    });

    return positions;
  }, [projectData]);

  // 动画效果
  useFrame((state) => {
    if (groupRef.current && visible) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.2) * 0.1;
      groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.2;
    }
  });

  if (!projectData || !visible) return null;

  return (
    <group ref={groupRef} position={position}>
      {/* 项目标题 */}
      <Text
        position={[0, 5, 0]}
        fontSize={0.8}
        color="cyan"
        anchorX="center"
        anchorY="middle"
      >
        {projectData.project.name}
      </Text>

      {/* 实体节点 */}
      {entityPositions.map(({ entity, position: entityPos }, index) => (
        <group key={entity.name} position={entityPos}>
          {/* 实体球体 */}
          <Sphere
            args={[0.5, 32, 16]}
            onClick={() => setHoveredEntity(hoveredEntity === entity.name ? null : entity.name)}
            onPointerOver={() => document.body.style.cursor = 'pointer'}
            onPointerOut={() => document.body.style.cursor = 'auto'}
          >
            <meshStandardMaterial
              color={hoveredEntity === entity.name ? '#ff6b6b' : '#4dabf7'}
              emissive={hoveredEntity === entity.name ? '#ff6b6b' : '#4dabf7'}
              emissiveIntensity={0.2}
            />
          </Sphere>

          {/* 实体标签 */}
          <Text
            position={[0, 0.8, 0]}
            fontSize={0.3}
            color="white"
            anchorX="center"
            anchorY="middle"
          >
            {entity.name}
          </Text>

          {/* 悬停时显示详细信息 */}
          {hoveredEntity === entity.name && (
            <Html distanceFactor={10}>
              <div className="bg-black/80 text-white p-3 rounded-lg border border-cyan-500/30 max-w-xs">
                <h4 className="font-bold text-cyan-400 mb-2">{entity.name}</h4>
                <p className="text-xs text-gray-300 mb-2">{entity.description}</p>
                <div className="text-xs">
                  <p className="font-semibold text-cyan-300">属性:</p>
                  <ul className="text-gray-400">
                    {entity.attributes?.map((attr: any, i: number) => (
                      <li key={i} className="ml-2">
                        {attr.name}: {attr.type}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Html>
          )}

          {/* 实体间连接线 */}
          {projectData.erModel.relationships?.map((relationship) => {
            if (relationship.source === entity.name || relationship.target === entity.name) {
              const targetIndex = entityPositions.findIndex(
                (ep) => ep.entity.name ===
                (relationship.source === entity.name ? relationship.target : relationship.source)
              );

              if (targetIndex !== -1) {
                const targetPos = entityPositions[targetIndex].position;
                const midPoint = [
                  (entityPos[0] + targetPos[0]) / 2,
                  (entityPos[1] + targetPos[1]) / 2 + 1,
                  (entityPos[2] + targetPos[2]) / 2,
                ] as [number, number, number];

                return (
                  <group key={`${relationship.source}-${relationship.target}`}>
                    {/* 连接线 */}
                    <line>
                      <bufferGeometry>
                        <bufferAttribute
                          attachObject={['attributes', 'position']}
                          count={2}
                          array={new Float32Array([
                            entityPos[0], entityPos[1], entityPos[2],
                            targetPos[0], targetPos[1], targetPos[2],
                          ])}
                          itemSize={3}
                        />
                      </bufferGeometry>
                      <lineBasicMaterial color="cyan" opacity={0.6} transparent />
                    </line>

                    {/* 关系标签 */}
                    <Text
                      position={midPoint}
                      fontSize={0.2}
                      color="yellow"
                      anchorX="center"
                      anchorY="middle"
                    >
                      {relationship.type}
                    </Text>
                  </group>
                );
              }
            }
            return null;
          })}
        </group>
      ))}

      {/* 中心节点 - 数据库 */}
      <Box args={[1, 1, 1]} position={[0, 0, 0]}>
        <meshStandardMaterial color="orange" emissive="orange" emissiveIntensity={0.3} />
      </Box>

      <Text
        position={[0, -0.8, 0]}
        fontSize={0.3}
        color="white"
        anchorX="center"
        anchorY="middle"
      >
        {projectData.databaseSchema.name}
      </Text>

      {/* 表数量指示器 */}
      <Text
        position={[0, 6, 0]}
        fontSize={0.4}
        color="green"
        anchorX="center"
        anchorY="middle"
      >
        {projectData.databaseSchema.tables?.length || 0} 个表
      </Text>
    </group>
  );
};

export default ProjectVisualization;