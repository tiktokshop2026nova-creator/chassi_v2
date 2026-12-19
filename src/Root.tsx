import React from 'react';
import {Composition} from 'remotion';
import {ChassiV2Proto} from './ChassiV2Proto';
import {ChassiV2Director} from './ChassiV2Director';
import {ChassiV2Sinergia} from './ChassiV2Sinergia';
import {AviaoDroneV2Chassi2} from './AviaoDroneV2Chassi2';
import {LeitorDiretorV32} from './diretor/LeitorDiretorV32';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="ChassiV2Proto"
      component={ChassiV2Proto}
      durationInFrames={300}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="ChassiV2Director"
      component={ChassiV2Director}
      durationInFrames={300}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="ChassiV2Sinergia"
      component={ChassiV2Sinergia}
      durationInFrames={330}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="AviaoDroneV2Chassi2"
      component={AviaoDroneV2Chassi2}
      durationInFrames={953}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="AviaoDroneV2DiretorV32"
      component={LeitorDiretorV32}
      durationInFrames={958}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);
